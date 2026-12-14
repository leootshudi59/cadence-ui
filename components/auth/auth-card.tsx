import { CircleAlert, Info } from "lucide-react";
import type { Control, FieldPath, FieldValues } from "react-hook-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

// The shared frame of /login, /signup and /signup/verify: the same shadcn
// Card the rest of the app uses, centered, nothing new visually.

export function AuthCard({
  title,
  description,
  footer,
  children,
}: {
  title: string;
  description: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-md py-10">
      <Card>
        <CardHeader>
          <CardTitle role="heading" aria-level={1} className="text-xl">
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
        {footer ? (
          <CardFooter className="justify-center border-t py-3 text-sm text-muted-foreground">
            {footer}
          </CardFooter>
        ) : null}
      </Card>
    </div>
  );
}

/** Shown while the session is still being restored (or a redirect is under way). */
export function AuthCardSkeleton() {
  return (
    <div className="mx-auto w-full max-w-md py-10" aria-busy="true">
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-56" />
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </CardContent>
      </Card>
    </div>
  );
}

/** A failure above the fields: `role="alert"`, announced at once. */
export function FormError({ children }: { children: React.ReactNode }) {
  return (
    <Alert variant="destructive" role="alert" data-form-message="error">
      <CircleAlert />
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}

/** A neutral notice above the fields: `role="status"`. */
export function FormNotice({ children }: { children: React.ReactNode }) {
  return (
    <Alert role="status" data-form-message="notice">
      <Info />
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}

/** One labelled text input bound to react-hook-form, with its own error line. */
export function AuthField<TValues extends FieldValues>({
  control,
  name,
  label,
  ...inputProps
}: {
  control: Control<TValues>;
  name: FieldPath<TValues>;
  label: string;
} & Pick<
  React.ComponentProps<typeof Input>,
  "type" | "autoComplete" | "inputMode" | "maxLength" | "autoFocus"
>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="flex flex-col gap-1.5">
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input {...inputProps} {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
