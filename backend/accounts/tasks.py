from django.tasks import task

@task()
def send_courier_onboarding_email():
    pass

@task()
def send_otp_email():
    pass