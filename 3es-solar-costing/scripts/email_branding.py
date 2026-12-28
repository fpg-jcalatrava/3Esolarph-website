"""Email-safe 3Es signature for customer-facing messages."""
from email.message import EmailMessage
from html import escape
from pathlib import Path

SIGNATURE_TEXT = (
    "3Es Solar Energy Solutions and Services\n"
    "Design | Supply | Install | Support\n"
    "sales@3esolarph.com\n"
    "Viber: https://viber.me/639272061608\n"
    "https://3esolarph.com"
)


def add_branded_content(message: EmailMessage, body: str, logo_path: Path) -> None:
    """Preserve the sender's message as text and add an inline, CID-linked logo."""
    message.set_content(f"{body.rstrip()}\n\n-- \n{SIGNATURE_TEXT}\n")
    body_html = escape(body).replace('\n', '<br>\n')
    message.add_alternative(f'''<!doctype html><html><body style="margin:0;padding:0;background:#ffffff;color:#173d2d;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;">
<div style="max-width:620px;margin:0;padding:24px 16px;text-align:left;">
<div style="color:#263d32;">{body_html}</div>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:28px;border-collapse:collapse;border-top:2px solid #dfece0;width:100%;max-width:460px;"><tr><td style="padding:20px 0 0;">
<img src="cid:3es-logo" alt="3Es Solar Energy Solutions and Services" width="180" style="display:block;width:180px;max-width:100%;height:auto;border:0;">
<p style="margin:14px 0 3px;font-weight:bold;color:#124d32;font-size:14px;">3Es Solar Energy Solutions and Services</p>
<p style="margin:0 0 10px;color:#65806c;font-size:11px;letter-spacing:1px;">DESIGN &nbsp;·&nbsp; SUPPLY &nbsp;·&nbsp; INSTALL &nbsp;·&nbsp; SUPPORT</p>
<p style="margin:0;color:#486552;font-size:13px;"><a href="mailto:sales@3esolarph.com" style="color:#145b38;text-decoration:none;">sales@3esolarph.com</a><br><a href="https://viber.me/639272061608" style="color:#145b38;text-decoration:none;">Chat with us on Viber</a> &nbsp;·&nbsp; <a href="https://3esolarph.com" style="color:#145b38;text-decoration:none;">3esolarph.com</a></p>
</td></tr></table></div></body></html>''', subtype='html')
    html_part = message.get_payload()[-1]
    html_part.add_related(logo_path.read_bytes(), maintype='image', subtype='png', cid='<3es-logo>', disposition='inline', filename='3es-logo.png')
