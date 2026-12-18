import BackLink from "@/components/BackLink";
import ReviewDeal from "@/components/review/ReviewDeal";
import { serverToday } from "@/lib/server-today";

export const dynamic = "force-dynamic";

export default function ReviewPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-5 md:px-8 md:py-8">
      <BackLink>Back to Deals</BackLink>
      <h1 className="mt-1 text-[28px] font-semibold leading-tight text-ink" style={{ letterSpacing: "-0.5px" }}>
        Review deal
      </h1>
      <ReviewDeal today={serverToday()} />
    </div>
  );
}
