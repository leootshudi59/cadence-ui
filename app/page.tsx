import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="py-6">
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Welcome to Cadence</CardTitle>
          <CardDescription>
            Trips and Calendar are live against mock data. Traveler, Document,
            and Expense screens land in a future session, once cadence-api has
            real routes to build against.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex gap-2">
          <Link href="/trips" className={buttonVariants({ size: "sm" })}>
            View trips
          </Link>
          <Link
            href="/calendar"
            className={buttonVariants({ size: "sm", variant: "outline" })}
          >
            View calendar
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
