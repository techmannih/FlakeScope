from collections import defaultdict

from django.middleware.csrf import get_token
from django.views.decorators.csrf import csrf_protect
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
@csrf_protect
def results(request):
    if request.method == "POST":
        form = ResultSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        form.save()
        return Response(form.data, status=201)

    rows = list(Result.objects.all())
    return Response({
        "csrf": get_token(request),
        "runs": ResultSerializer(rows, many=True).data,
        "flaky": find_flaky_tests(rows),
    })
