"""
Branded HTML email helpers for Surgical And Scientific Solutions.
"""
import os
import smtplib
from email.message import EmailMessage
from html import escape

BRAND_COLOR = '#3B131E'
ACCENT_COLOR = '#C9A227'
SITE_NAME = os.getenv('SITE_NAME', 'Surgical And Scientific Solutions')


def _base_template(title, inner_html, footer_note=''):
    return f"""<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">
  <div style="max-width:600px;margin:0 auto;padding:24px 16px;">
    <div style="background:{BRAND_COLOR};padding:20px 28px;border-radius:12px 12px 0 0;">
      <div style="color:#ffffff;font-size:18px;font-weight:bold;letter-spacing:0.4px;">{escape(SITE_NAME)}</div>
      <div style="color:{ACCENT_COLOR};font-size:11px;letter-spacing:2px;text-transform:uppercase;margin-top:4px;">Medical &amp; Laboratory Supplies</div>
    </div>
    <div style="background:#ffffff;padding:28px;border-left:1px solid #e5e7eb;border-right:1px solid #e5e7eb;">
      <h1 style="margin:0 0 16px;font-size:20px;color:{BRAND_COLOR};">{title}</h1>
      {inner_html}
    </div>
    <div style="background:#fafafa;padding:18px 28px;border:1px solid #e5e7eb;border-radius:0 0 12px 12px;font-size:12px;color:#6b7280;line-height:1.6;">
      {footer_note or 'This is an automated message from ' + escape(SITE_NAME) + '. Please do not reply directly to this email.'}
      <div style="margin-top:8px;">&copy; {escape(SITE_NAME)}</div>
    </div>
  </div>
</body>
</html>"""


def _button(url, label):
    return (f'<a href="{escape(url, quote=True)}" style="display:inline-block;background:{BRAND_COLOR};'
            f'color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px;padding:12px 28px;'
            f'border-radius:8px;margin-top:8px;">{escape(label)}</a>')


def _cart_items(items):
    if not items:
        return ''
    rows = []
    subtotal = 0
    for item in items:
        image = escape(str(item.get('image') or ''), quote=True)
        quantity = max(1, int(item.get('quantity') or 1))
        price = float(item.get('price') or 0)
        line_total = price * quantity
        subtotal += line_total
        image_html = (f'<img src="{image}" alt="" width="56" height="56" style="display:block;width:56px;height:56px;object-fit:cover;border-radius:6px;">'
                      if image else '<div style="width:56px;height:56px;background:#f4f4f5;border-radius:6px;"></div>')
        rows.append(
            f'<tr><td style="padding:8px 0;width:68px;">{image_html}</td>'
            f'<td style="padding:8px 12px;font-size:13px;color:#1f2937;">{escape(str(item.get("name") or "Product"))}'
            f'<div style="font-size:12px;color:#6b7280;margin-top:3px;">Quantity: {quantity} · Unit price: ₹{price:,.2f}</div></td>'
            f'<td style="padding:8px 0;text-align:right;font-size:13px;font-weight:bold;color:{BRAND_COLOR};white-space:nowrap;">₹{line_total:,.2f}</td></tr>'
        )
    return (f'<div style="margin-top:20px;"><div style="font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;">Quote items</div>'
            '<table style="width:100%;border-collapse:collapse;">' + ''.join(rows) +
            f'<tr><td colspan="2" style="padding:12px 0 0;border-top:1px solid #e5e7eb;text-align:right;font-size:13px;font-weight:bold;color:{BRAND_COLOR};">Estimated subtotal</td>'
            f'<td style="padding:12px 0 0;border-top:1px solid #e5e7eb;text-align:right;font-size:15px;font-weight:bold;color:{BRAND_COLOR};white-space:nowrap;">₹{subtotal:,.2f}</td></tr>'
            '</table></div>')


def verification_email(name, code):
    inner = f"""
      <p style="margin:0 0 12px;font-size:14px;line-height:1.7;">Hello {escape(name or 'there')},</p>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.7;">Thank you for creating an account. Use the verification code below to activate it. The code expires in 10 minutes.</p>
      <div style="text-align:center;margin:24px 0;">
        <div style="display:inline-block;background:#f4f4f5;border:2px dashed {BRAND_COLOR};border-radius:10px;padding:16px 40px;font-size:30px;font-weight:bold;letter-spacing:10px;color:{BRAND_COLOR};">{escape(code)}</div>
      </div>
      <p style="margin:0;font-size:13px;color:#6b7280;line-height:1.6;">If you did not create this account, you can safely ignore this email.</p>"""
    return _base_template('Verify your email address', inner)


def password_reset_email(name, reset_url):
    inner = f"""
      <p style="margin:0 0 12px;font-size:14px;line-height:1.7;">Hello {escape(name or 'there')},</p>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.7;">We received a request to reset your password. Click the button below to choose a new password. This link expires in 1 hour.</p>
      <div style="text-align:center;margin:8px 0 20px;">{_button(reset_url, 'Reset Password')}</div>
      <p style="margin:0 0 8px;font-size:13px;color:#6b7280;">If the button does not work, copy this link into your browser:</p>
      <p style="margin:0;word-break:break-all;font-size:12px;color:{BRAND_COLOR};">{escape(reset_url)}</p>
      <p style="margin:16px 0 0;font-size:13px;color:#6b7280;line-height:1.6;">If you did not request a password reset, no action is needed and your password remains unchanged.</p>"""
    return _base_template('Reset your password', inner)


def enquiry_acknowledgment_email(name, product, ticket_id=None, cart_items=None):
    product_line = (f'<p style="margin:0 0 12px;font-size:14px;line-height:1.7;">Product of interest: '
                    f'<strong style="color:{BRAND_COLOR};">{escape(product)}</strong></p>') if product else ''
    inner = f"""
      <p style="margin:0 0 12px;font-size:14px;line-height:1.7;">Hello {escape(name)},</p>
      <p style="margin:0 0 12px;font-size:14px;line-height:1.7;">Thank you for your enquiry. Our team has received your request and will get back to you shortly with the details you need.</p>
      {product_line}
      {f'<p style="margin:0 0 12px;font-size:13px;color:#6b7280;">Reference: <strong style="color:{BRAND_COLOR};">{escape(ticket_id)}</strong></p>' if ticket_id else ''}
      {_cart_items(cart_items)}
      <p style="margin:0;font-size:14px;line-height:1.7;">For urgent requirements, feel free to call us directly.</p>"""
    return _base_template('We received your enquiry', inner)


def enquiry_notification_email(enquiry):
    def row(label, value):
        if not value:
            return ''
        return (f'<tr><td style="padding:8px 12px;font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:1px;'
                f'border-bottom:1px solid #f3f4f6;white-space:nowrap;">{escape(label)}</td>'
                f'<td style="padding:8px 12px;font-size:14px;color:#1f2937;border-bottom:1px solid #f3f4f6;">{escape(str(value))}</td></tr>')

    inner = f"""
      <p style="margin:0 0 16px;font-size:14px;line-height:1.7;">A new enquiry was submitted on the website.</p>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e5e7eb;border-radius:8px;">
        {row('Name', enquiry.name)}
        {row('Email', enquiry.email)}
        {row('Phone', enquiry.phone)}
        {row('Organization', enquiry.organization)}
        {row('Product', enquiry.product)}
        {row('Quantity', enquiry.quantity)}
        {row('Source', enquiry.source)}
      </table>
      {('<p style="margin:16px 0 0;font-size:14px;line-height:1.7;background:#f9fafb;border-left:3px solid ' + BRAND_COLOR + ';padding:12px 16px;">' + escape(enquiry.message) + '</p>') if enquiry.message else ''}
      {_cart_items(enquiry.cart_items)}
      <p style="margin:16px 0 0;font-size:13px;color:#6b7280;">Open the admin panel to review and reply to this enquiry.</p>"""
    return _base_template('New website enquiry', inner,
                          footer_note='This notification was generated by the website enquiry system.')


def enquiry_reply_email(enquiry, reply_message, admin_name, subject_prefix='Response to your enquiry'):
    original = ''
    if enquiry.message:
        original = (f'<div style="margin-top:20px;border-left:3px solid #e5e7eb;padding:10px 16px;background:#f9fafb;">'
                    f'<div style="font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;">Your original enquiry</div>'
                    f'<div style="font-size:13px;color:#4b5563;line-height:1.6;">{escape(enquiry.message)}</div></div>')
    product_line = (f'<p style="margin:0 0 12px;font-size:13px;color:#6b7280;">Regarding: '
                    f'<strong style="color:{BRAND_COLOR};">{escape(enquiry.product)}</strong></p>') if enquiry.product else ''
    inner = f"""
      <p style="margin:0 0 12px;font-size:14px;line-height:1.7;">Hello {escape(enquiry.name)},</p>
      {product_line}
      {_cart_items(enquiry.cart_items)}
      <div style="font-size:14px;line-height:1.8;white-space:pre-wrap;">{escape(reply_message)}</div>
      {original}
      <p style="margin:20px 0 0;font-size:14px;line-height:1.7;">Best regards,<br><strong>{escape(admin_name)}</strong><br>{escape(SITE_NAME)}</p>"""
    return _base_template(subject_prefix, inner,
                          footer_note='You can reply directly to this email to continue the conversation.')


def send_email(to_email, subject, html_body, text_body=None, reply_to=None):
    server = os.getenv('MAIL_SERVER')
    username = os.getenv('MAIL_USERNAME')
    password = os.getenv('MAIL_PASSWORD')
    if not server or not username or not password:
        raise RuntimeError('Email service is not configured')
    recipients = [to_email] if isinstance(to_email, str) else list(to_email)
    message = EmailMessage()
    message['Subject'] = subject
    message['From'] = os.getenv('MAIL_DEFAULT_SENDER', username)
    message['To'] = ', '.join(recipients)
    if reply_to:
        message['Reply-To'] = reply_to
    message.set_content(text_body or 'Please view this email in an HTML-compatible email client.')
    message.add_alternative(html_body, subtype='html')
    with smtplib.SMTP(
        server,
        int(os.getenv('MAIL_PORT', '587')),
        timeout=int(os.getenv('MAIL_TIMEOUT', '10')),
    ) as smtp:
        if os.getenv('MAIL_USE_TLS', 'True').lower() == 'true':
            smtp.starttls()
        smtp.login(username, password)
        smtp.send_message(message)
