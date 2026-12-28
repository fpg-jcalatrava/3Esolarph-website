"""Send a prepared quotation over TLS. Message and PDF are read from private files."""
import json
import os
import smtplib
import ssl
import sys
from email.message import EmailMessage
from email.utils import formataddr
from pathlib import Path
from email_branding import add_branded_content

with open(sys.argv[1], encoding='utf-8') as f:
    data = json.load(f)
message = EmailMessage()
sender = 'sales@3esolarph.com'
message['From'] = formataddr(('3Es Solar Sales', sender))
message['To'] = data['to']
if data.get('cc'):
    message['Cc'] = data['cc']
message['Subject'] = data['subject']
add_branded_content(message, data['body'], Path(__file__).resolve().parent.parent / 'public' / '3es-brand-logo-transparent.png')
message.add_attachment(Path(sys.argv[2]).read_bytes(), maintype='application', subtype='pdf', filename=data['filename'])
host = os.environ['SMTP_HOST']
port = int(os.environ.get('SMTP_PORT', '587'))
mode = os.environ.get('SMTP_SECURITY', 'starttls').lower()
context = ssl.create_default_context()
if mode == 'tls':
    connection = smtplib.SMTP_SSL(host, port, timeout=20, context=context)
elif mode == 'starttls':
    connection = smtplib.SMTP(host, port, timeout=20)
else:
    raise ValueError('SMTP_SECURITY must be tls or starttls')
with connection:
    if mode == 'starttls':
        connection.ehlo()
        connection.starttls(context=context)
        connection.ehlo()
    username = os.environ.get('SMTP_USER', '')
    password = os.environ.get('SMTP_PASSWORD', '')
    if username:
        connection.login(username, password)
    # Bcc is sent only as an SMTP envelope recipient; it never appears in message headers.
    recipients = list(dict.fromkeys([data['to'].lower(), data['bcc'].lower()] + ([data['cc'].lower()] if data.get('cc') else [])))
    refused = connection.send_message(message, from_addr=sender, to_addrs=recipients)
    refused_addresses = {address.lower() for address in refused}
    print(json.dumps({'clientAccepted': data['to'].lower() not in refused_addresses,
                      'bccAccepted': data['bcc'].lower() not in refused_addresses,
                      'ccAccepted': not data.get('cc') or data['cc'].lower() not in refused_addresses}))
