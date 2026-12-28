import importlib.util
import unittest
from email.message import EmailMessage
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('email_branding', ROOT / 'scripts' / 'email_branding.py')
branding = importlib.util.module_from_spec(spec)
spec.loader.exec_module(branding)


class EmailBrandingTest(unittest.TestCase):
    def test_message_has_plain_text_html_and_inline_logo(self):
        message = EmailMessage()
        branding.add_branded_content(message, 'Hello <Client>\nPlease review & reply.', ROOT / 'public' / '3es-brand-logo-transparent.png')
        plain = message.get_body(preferencelist=('plain',)).get_content()
        html = message.get_body(preferencelist=('html',)).get_content()
        self.assertIn('Hello <Client>', plain)
        self.assertIn('sales@3esolarph.com', plain)
        self.assertIn('Hello &lt;Client&gt;', html)
        self.assertIn('review &amp; reply', html)
        self.assertIn('cid:3es-logo', html)
        images = [part for part in message.walk() if part.get_content_type() == 'image/png']
        self.assertEqual(len(images), 1)
        self.assertEqual(images[0]['Content-ID'], '<3es-logo>')
        self.assertEqual(images[0].get_content_disposition(), 'inline')


if __name__ == '__main__':
    unittest.main()
