import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background text-foreground">
      <div className="text-6xl font-light text-muted-foreground">404</div>
      <h1 className="text-xl font-medium">Page not found</h1>
      <p className="text-muted-foreground text-sm">The page you're looking for doesn't exist.</p>
      <Link href="/" className="mt-2 text-primary text-sm underline underline-offset-2">
        Back to Promptly
      </Link>
    </div>
  );
}
