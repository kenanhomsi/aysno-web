"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { AlertCircle, RotateCcw, Home } from "lucide-react";
import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4">
      <Card className="w-full max-w-md border-border/50 shadow-xl animate-fade-in">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-destructive/10">
            <AlertCircle className="size-8 text-destructive" strokeWidth={1.5} />
          </div>
          <h1 className="text-xl font-bold">Something went wrong</h1>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {error.message || "An unexpected error occurred."}
          </p>
        </CardHeader>
        <CardContent className="text-center text-sm text-muted-foreground">
          You can try again or return to the dashboard.
        </CardContent>
        <CardFooter className="flex justify-center gap-3 pt-2">
          <Button variant="outline" onClick={reset} className="gap-2">
            <RotateCcw className="size-4" />
            Try again
          </Button>
          <Button asChild className="gap-2">
            <Link href="/">
              <Home className="size-4" />
              Dashboard
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
