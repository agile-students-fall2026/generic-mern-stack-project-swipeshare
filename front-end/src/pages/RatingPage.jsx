import "./RatingPage.css";
import { Header } from "@/components/Header";
import { authFetch } from "@/lib/authFetch";
import { toast } from "@/lib/toast";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import RatingSlider from "../components/ratingSlider.jsx";

const MAX_COMMENT_LENGTH = 500;

async function errorFrom(res, fallback) {
  const json = await res.json().catch(() => null);
  return new Error(json?.message ?? fallback);
}

function RatingPage() {
  const { id } = useParams();
  const [slot, setSlot] = useState(<span></span>);
  const [userRating, setUserRating] = useState(-1);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const rated = userRating > 0;

  async function handleReviewSubmit() {
    if (!rated || submitting) return;
    setSubmitting(true);
    try {
      const r = await authFetch("/api/review", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          purchaseId: id,
          rating: userRating,
          comment,
        }),
      });
      if (!r.ok) throw await errorFrom(r, "Couldn't submit your rating");
      navigate("/select-user-type", { replace: true });
    } catch (e) {
      toast.add({ type: "error", description: e.message });
      setSubmitting(false);
    }
  }

  useEffect(() => {
    async function fetchOtherParty() {
      try {
        const [purchaseRes, meRes] = await Promise.all([
          authFetch(`/api/purchases/${id}`),
          authFetch("/api/me"),
        ]);
        if (!purchaseRes.ok) {
          throw await errorFrom(purchaseRes, "Purchase not found");
        }
        if (!meRes.ok) throw await errorFrom(meRes, "Please sign in again");
        const purchase = await purchaseRes.json();
        const me = await meRes.json();
        const other =
          purchase.listingId.seller._id === me._id
            ? purchase.buyer
            : purchase.listingId.seller;
        setSlot(
          <p className="rate-name">
            {other.firstName} {other.lastInitial}.
          </p>,
        );
      } catch (e) {
        toast.add({ type: "error", description: e.message });
      }
    }
    fetchOtherParty();
  }, [id]);

  return (
    <div>
      <Header title="Rating" />
      <div className="rating-container">
        <p className="rate-name-header">Rate your experience with</p>
        {slot}
        <RatingSlider setUserRating={setUserRating} />
        <p className="comment-box-header">Comment</p>
        <textarea
          className="comment-box"
          type="text"
          placeholder="Write a comment..."
          maxLength={MAX_COMMENT_LENGTH}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
        <p className="comment-count">
          {comment.length}/{MAX_COMMENT_LENGTH}
        </p>
        <button
          className="submit-button"
          onClick={handleReviewSubmit}
          disabled={!rated || submitting}
        >
          {submitting ? "Submitting..." : "Submit Rating"}
        </button>
        {!rated && <p className="rating-hint">Tap the stars to rate</p>}
      </div>
    </div>
  );
}

export default RatingPage;
