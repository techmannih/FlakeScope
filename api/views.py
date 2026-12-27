from collections import defaultdict

from django.conf import settings
from django.middleware.csrf import get_token
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.cache import never_cache
from rest_framework import serializers
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import Result


class ResultSerializer(serializers.ModelSerializer):
    commit = serializers.RegexField(
        r"^[0-9a-fA-F]{7,40}$",
        error_messages={"invalid": "Use 7 to 40 hexadecimal characters."},
    )

    def validate_commit(self, value):
        return value.lower()

    class Meta:
        model = Result
        fields = ["id", "project", "test", "commit", "passed", "note", "created"]
        read_only_fields = ["id", "created"]


def find_flaky_tests(results):
    """A pass and a failure on the same revision indicate a possible flaky test."""
    outcomes = defaultdict(set)
    for row in results:
        key = (row.project, row.test, row.commit)
        outcomes[key].add(row.passed)

    return [
        {"project": project, "test": test, "commit": commit}
        for (project, test, commit), values in outcomes.items()
        if len(values) == 2
    ]


@api_view(["GET", "POST"])
@never_cache
@csrf_protect
def results(request):
    if request.method == "POST":
        form = ResultSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        if settings.PUBLIC_DEMO:
            # Public visitors get the same examples, but never share their own attempts.
            previous = ResultSerializer(data=request.data.get("history", []), many=True, max_length=249)
            previous.is_valid(raise_exception=True)
            row = Result(**form.validated_data)
            history = [Result(**item) for item in previous.validated_data]
            return Response({
                "run": ResultSerializer(row).data,
                "flaky": find_flaky_tests([row, *history]),
            }, status=201)
        form.save()
        return Response(form.data, status=201)

    rows = list(Result.objects.all())
    return Response({
        "csrf": get_token(request),
        "demo": settings.PUBLIC_DEMO,
        "runs": ResultSerializer(rows, many=True).data,
        "flaky": find_flaky_tests(rows),
    })
