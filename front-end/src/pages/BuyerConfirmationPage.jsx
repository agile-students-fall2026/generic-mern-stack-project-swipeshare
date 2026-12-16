import "./BuyerConfirmationPage.css";
import { Header } from "@/components/Header";
import { authFetch } from "@/lib/authFetch";
import { useGoBack } from "@/lib/navigations";
import { toast } from "@/lib/toast";
import { fullNameInitial } from "@/lib/utils";
import {
  faCheckCircle,
  faCircleXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { format } from "date-fns";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";

function BuyerConfirmationPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(false);
  const navigate = useNavigate();
  const goBack = useGoBack("/marketplace");

  function stringifyDate(dateObj) {
    let nowTime = new Date();
    let scheduledDate = new Date(dateObj);
    let distanceMs = scheduledDate - nowTime;
    let distanceHrs = Math.floor(distanceMs / (1000 * 60 * 60));
    let distanceMins = Math.floor(
      (distanceMs % (1000 * 60 * 60)) / (1000 * 60),
    );
    let toReturn = "";

    if (nowTime.toDateString() === scheduledDate.toDateString()) {
      toReturn = `Today at ${format(scheduledDate, "h:mm a")}`;
      if (distanceHrs === 0) {
        toReturn += `, in ${distanceMins}m`;
      } else if (distanceHrs > 0) {
        toReturn += `, in ${distanceHrs}h ${distanceMins}m`;
      }
    } else {
      toReturn = `${scheduledDate.toDateString()} at ${format(scheduledDate, "h:mm a")}`;
    }
    return toReturn;
  }

  async function updatePurchase(action) {
    setUpdating(true);
    try {
      const r = await authFetch(`/api/purchases/${id}/${action}`, {
        method: "POST",
      });
      const json = await r.json().catch(() => null);
      if (!r.ok) {
        throw new Error(json?.message ?? "Couldn't update this purchase");
      }
      if (action === "complete") {
        navigate(`/purchases/${json._id}/rate`, { replace: true });
      } else {
        goBack();
      }
    } catch (e) {
      toast.add({ type: "error", description: e.message });
      setUpdating(false);
    }
  }

  function handleCall() {
    window.location.href = `tel:${data.sellerPhone}`;
  }

  function handleText() {
    window.location.href = `sms:${data.sellerPhone}`;
  }

  useEffect(() => {
    authFetch(`/api/purchases/${id}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    }).then(async (r) => {
      if (!r.ok) {
        const message =
          (await r.json().catch(() => null))?.message ?? "Purchase not found";
        setError(message);
        toast.add({ type: "error", description: message });
        return;
      }

      r.json().then((purchaseDetails) => {
        let paymentTypeString = "";
        let paymentMethods = purchaseDetails.listingId.paymentMethods
          .map((method) =>
            (method.charAt(0).toUpperCase() + method.slice(1)).replace(
              "_c",
              " Pay C",
            ),
          )
          .join(", ");

        if (purchaseDetails.listingId.paymentMethods.length > 2) {
          // insert "or"
          let lastCommaIndex = paymentMethods.lastIndexOf(",");
          paymentTypeString =
            paymentMethods.substring(0, lastCommaIndex) +
            ", or" +
            paymentMethods.substring(lastCommaIndex + 1);
        } else if (purchaseDetails.listingId.paymentMethods.length === 2) {
          let lastCommaIndex = paymentMethods.lastIndexOf(",");
          paymentTypeString =
            paymentMethods.substring(0, lastCommaIndex) +
            " or" +
            paymentMethods.substring(lastCommaIndex + 1);
        } else {
          paymentTypeString = paymentMethods;
        }

        setData({
          sellerName: fullNameInitial(purchaseDetails.listingId.seller),
          inPerson: purchaseDetails.listingId.fulfillment === "in_person",
          meetupLocation: purchaseDetails.diningHall
            ? purchaseDetails.diningHall.name
            : "GrubHub",
          meetupTimeString: purchaseDetails.meetAt
            ? stringifyDate(purchaseDetails.meetAt)
            : "",
          sellerPhone:
            purchaseDetails.listingId.seller.phone?.replaceAll("-", "") ?? "",
          paymentTypeString: paymentTypeString,
          status: purchaseDetails.status,
        });
      });
    });
  }, [id]);

  if (error) {
    return (
      <div>
        <Header title="Purchase" />
        <p className="p-4 text-center">{error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div>
        <Header title="Purchase" />
        <p className="p-4">Loading...</p>
      </div>
    );
  }

  const cancelled = data.status === "cancelled";
  const heading = cancelled
    ? "Cancelled"
    : data.status === "completed"
      ? "Completed"
      : "Confirmed";

  return (
    <div>
      <Header title="Purchase" />
      <div className="confirmation-container">
        <div className="confirmation-icon-container">
          <FontAwesomeIcon
            icon={cancelled ? faCircleXmark : faCheckCircle}
            className="confirmation-icon"
            style={{
              fontSize: "80px",
              color: cancelled ? "gray" : "forestGreen",
            }}
          />
          <p className="confirmation-message">
            Purchase
            <br />
            {heading}
          </p>
        </div>
        <p className="confirmation-meetup-name">
          {data.inPerson
            ? `Meet ${data.sellerName} outside`
            : `${data.sellerName} will purchase from`}
        </p>
        <p className="confirmation-meetup-location">{data.meetupLocation}</p>
        <p className="confirmation-meetup-time">{data.meetupTimeString}</p>
        {data.paymentTypeString && (
          <p className="confirmation-payment-methods">
            Pay by {data.paymentTypeString}
          </p>
        )}
        {data.status === "pending" ? (
          <>
            <button
              className="submit-button"
              onClick={() => updatePurchase("complete")}
              disabled={updating}
            >
              {updating ? "Updating..." : "Mark as Complete"}
            </button>
            <button
              className="submit-button"
              onClick={() => updatePurchase("cancel")}
              disabled={updating}
            >
              Cancel Purchase
            </button>
          </>
        ) : (
          <p>This purchase is {data.status}.</p>
        )}
        {data.sellerPhone && !cancelled && (
          <>
            <button className="submit-button" onClick={handleCall}>
              Call Seller
            </button>
            <button className="submit-button" onClick={handleText}>
              Text Seller
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default BuyerConfirmationPage;
