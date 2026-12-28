"""Send a temporary agent password over encrypted SMTP, with no CC or BCC."""
import json
import os
import smtplib
import ssl
import sys
from email.message import EmailMessage
from email.utils import formataddr

data = json.load(sys.stdin)
sender = 'sales@3esolarph.com'
message = EmailMessage()
message['From'] = formataddr(('3Es Solar Sales', sender))
message['To'] = data['email']
message['Subject'] = 'Your 3Es Solar agent account'
message.set_content('Hello,\n\nYour 3Es Solar agent sign-in details are:\n\nEmail: ' + data['email'] + '\nTemporary password: ' + data['password'] + '\n\nSign in at https://3esolarph.com/workspace/login. You will be required to change your temporary password before accessing the portal.\n\n3Es Solar Energy Solutions and Services\nsales@3esolarph.com | viber.me/639272061608 | 3esolarph.com\n')
mode = os.environ.get('SMTP_SECURITY', 'starttls').lower()
host, port = os.environ['SMTP_HOST'], int(os.environ.get('SMTP_PORT', '587'))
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
    if os.environ.get('SMTP_USER'):
        connection.login(os.environ['SMTP_USER'], os.environ.get('SMTP_PASSWORD', ''))
    refused = connection.send_message(message, from_addr=sender, to_addrs=[data['email']])
    if refused:
        raise RuntimeError('Recipient rejected by SMTP server')
