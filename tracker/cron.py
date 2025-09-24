from django.core.mail import send_mail
from django.contrib.auth import get_user_model
from django.utils import timezone



def send_daily_reminder():
    User = get_user_model()
    today = timezone.now().strftime("%Y-%m-%d")
    subject = "Daily Expense & Income Reminder"
    message = f"Hello! This is your reminder to log today's expenses and income ({today})."

    for user in User.objects.all():
        if user.email:
            send_mail(
                subject,
                message,
                None,  # uses DEFAULT_FROM_EMAIL
                [user.email],
                fail_silently=True,
            )
