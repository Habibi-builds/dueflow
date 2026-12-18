import Link from "next/link";
import ReviewDeal from "@/components/review/ReviewDeal";
import { serverToday } from "@/lib/server-today";

export const dynamic = "force-dynamic";

export default function ReviewPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-5 py-6 md:px-8 md:py-8">
      <Link href="/" className="text-[14px] font-medium text-ink-secondary transition-colors duration-200 hover:text-ink">
        Back to Deals
      </Link>
      <h1 className="mt-2 text-[28px] font-bold leading-tight text-ink">Review deal</h1>
      <ReviewDeal today={serverToday()} />
    </div>
  );
}
