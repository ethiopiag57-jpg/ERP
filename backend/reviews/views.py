"""
Review views:
  - Guests   : submit a review for their own checked-out booking
  - Public   : list published reviews (optionally filtered by room)
  - Admin    : list all reviews, toggle publish status
"""
from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminStaff
from .models import Review
from .serializers import ReviewCreateSerializer, ReviewSerializer, PublicReviewSerializer


# ── Guest: submit a review ────────────────────────────────────────────────────
class ReviewCreateView(APIView):
    """
    POST /api/v1/reviews/
    Authenticated guests only. One review per booking.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ReviewCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # Ownership check: re-use the booking already fetched by the serializer's validator
        booking = serializer._booking
        if booking.guest != request.user:
            return Response(
                {'detail': 'You can only review your own bookings.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        review = serializer.save(guest=request.user)

        # Notify staff about new review
        try:
            from hotel_backend.notify import notify_new_review
            notify_new_review(review)
        except Exception:
            pass

        return Response(ReviewSerializer(review).data, status=status.HTTP_201_CREATED)


# ── Public: list published reviews ───────────────────────────────────────────
class PublicReviewListView(generics.ListAPIView):
    """
    GET /api/v1/reviews/public/
    Optional: ?room_id=<int>  to filter by room
    """
    serializer_class   = PublicReviewSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        qs = Review.objects.filter(is_published=True).order_by('-created_at')
        room_id = self.request.query_params.get('room_id')
        if room_id:
            qs = qs.filter(room_id=room_id)
        return qs


# ── Admin: list all reviews + publish toggle ──────────────────────────────────
class AdminReviewListView(generics.ListAPIView):
    """GET /api/v1/reviews/admin/"""
    serializer_class   = ReviewSerializer
    permission_classes = [IsAdminStaff]
    queryset           = Review.objects.select_related('room', 'guest', 'booking').all()


class AdminReviewDetailView(APIView):
    """
    GET    /api/v1/reviews/admin/<id>/
    PATCH  /api/v1/reviews/admin/<id>/  – toggle is_published
    DELETE /api/v1/reviews/admin/<id>/
    """
    permission_classes = [IsAdminStaff]

    def _get(self, pk):
        try:
            return Review.objects.get(pk=pk)
        except Review.DoesNotExist:
            return None

    def get(self, request, pk):
        review = self._get(pk)
        if not review:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(ReviewSerializer(review).data)

    def patch(self, request, pk):
        review = self._get(pk)
        if not review:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        if 'is_published' in request.data:
            review.is_published = bool(request.data['is_published'])
            review.save()
        return Response(ReviewSerializer(review).data)

    def delete(self, request, pk):
        review = self._get(pk)
        if not review:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        review.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
