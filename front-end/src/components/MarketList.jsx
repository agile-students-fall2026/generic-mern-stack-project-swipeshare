import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  displayPrice,
  displayTime,
  displayWindow,
  fullNameInitial,
} from "@/lib/utils";
import { differenceInHours, format } from "date-fns";
import { Star } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";

const nextWindow = (windows, now) =>
  windows
    .map((w) => ({ start: new Date(w.start), end: new Date(w.end) }))
    .filter((w) => w.end > now)
    .sort((a, b) => a.start - b.start)[0];

const availability = (window, now) => {
  if (window.start > now) return displayWindow(window);
  const until =
    differenceInHours(window.end, now) < 24
      ? format(window.end, "h:mm a")
      : displayTime(window.end);
  return `Available now until ${until}`;
};

const MarketList = ({
  listings,
  basePath = "/listings",
  showStatus = false,
}) => {
  const [now] = useState(() => new Date());

  return (
    <>
      <div className="flex flex-col gap-2">
        {listings?.map((listing) => {
          const seller = listing?.seller;
          const price = displayPrice(listing.price);
          const fulfillment =
            listing.fulfillment === "in_person" ? "In Person" : "Online";
          const diningHalls =
            listing.fulfillment === "in_person"
              ? listing.diningHalls.map((h) => h.name).join(", ")
              : "Any GrubHub on-campus dining";
          const next = nextWindow(listing.windows ?? [], now);
          const details = [
            next && availability(next, now),
            listing.fulfillment === "online" && `${listing.quantity} left`,
          ].filter(Boolean);
          return (
            <Card key={listing._id} className="relative">
              <Link
                to={`${basePath}/${listing._id}`}
                className="absolute inset-0"
              />
              <CardHeader>
                <CardTitle className="flex flex-row gap-2 mb-2">
                  {showStatus ? (
                    <h2 className="capitalize">{listing.status}</h2>
                  ) : (
                    <>
                      <div className="flex flex-row gap-2 items-center">
                        <img
                          className="rounded-full"
                          src={seller.avatarUrl}
                          width={30}
                          height={30}
                        />
                        <h2>{fullNameInitial(seller)}</h2>
                      </div>
                      <div className="flex flex-row gap-1 items-center text-sm">
                        <Star className="size-4 text-amber-500 fill-amber-400" />{" "}
                        {seller.rating ?? "No Rating"}
                      </div>
                    </>
                  )}
                </CardTitle>
                <CardDescription>{fulfillment}</CardDescription>
                <CardAction className="flex flex-row gap-1 items-center text-lg">
                  ${price}
                </CardAction>
              </CardHeader>
              <CardContent>
                <p>{diningHalls}</p>
                {details.length > 0 && (
                  <p className="text-sm text-muted-foreground">
                    {details.join(" · ")}
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
};

export default MarketList;
