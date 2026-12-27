from django.db import models
from django.utils.timezone import now


class Result(models.Model):
    project = models.CharField(max_length=60)
    test = models.CharField(max_length=100)
    commit = models.CharField(max_length=40)
    passed = models.BooleanField()
    note = models.CharField(max_length=400, blank=True)
    created = models.DateTimeField(default=now)

    class Meta:
        ordering = ["-created", "-id"]

