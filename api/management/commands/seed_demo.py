from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils.timezone import now

from api.models import Result


class Command(BaseCommand):
    help = "Add example attempts when the database is empty."

    def handle(self, *args, **options):
        if Result.objects.exists():
            return
        # Each character represents one attempt on the same revision.
        examples = [
            ("Shopfront", "checkout.submit_order", "31db4c2", "PPFPPFP", "Confirmation timed out after 5 seconds."),
            ("Core API", "auth.refresh_token", "a9f4bd2", "PPPPPP", ""),
            ("Shopfront", "cart.update_quantity", "12cb46e", "PPPPP", ""),
            ("Core API", "orders.reserve_stock", "d98d2e0", "FF", "Expected 2 items in stock, found 1."),
            ("Shopfront", "account.save_address", "d39f138", "PPPP", ""),
            ("Core API", "search.filter_results", "a9f4bd2", "PFPPP", "Search returned an empty result set."),
            ("Shopfront", "cart.apply_coupon", "aba63f1", "PPPPPP", ""),
        ]
        for i, (project, test, commit, history, error) in enumerate(examples):
            for j, status in enumerate(reversed(history)):
                Result.objects.create(
                    project=project, test=test, commit=commit,
                    passed=status == "P", note=error if status == "F" else "",
                    created=now() - timedelta(minutes=3 + i * 8 + j * 62),
                )
        self.stdout.write("Sample runs added.")
