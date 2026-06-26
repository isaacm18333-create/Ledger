import { Link } from "wouter";
import { ScanLine, Sparkles, Table2, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

const features = [
  {
    icon: Sparkles,
    title: "AI extraction",
    body: "Snap a photo or drop a PDF — vendor, date, total, and tax category are read for you.",
  },
  {
    icon: Table2,
    title: "Organized ledger",
    body: "Every receipt in one sortable, filterable table you can edit in a click.",
  },
  {
    icon: FileSpreadsheet,
    title: "Tax-ready export",
    body: "Download a clean spreadsheet when it's time to file. No more shoebox of receipts.",
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between max-w-5xl">
          <div className="flex items-center gap-2">
            <img src={`${basePath}/logo.svg`} alt="Ledger" className="h-7 w-7" />
            <span className="text-lg font-semibold tracking-tight">Ledger</span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/sign-in">
              <Button variant="ghost" size="sm" data-testid="link-sign-in">
                Sign in
              </Button>
            </Link>
            <Link href="/sign-up">
              <Button size="sm" data-testid="link-sign-up">
                Sign up
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 max-w-5xl">
        <section className="py-20 md:py-28 text-center flex flex-col items-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground mb-6">
            <ScanLine className="h-3.5 w-3.5" />
            Receipt scanning for freelancers
          </div>
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight max-w-2xl">
            Turn receipts into a tax-ready ledger
          </h1>
          <p className="mt-5 text-base md:text-lg text-muted-foreground max-w-xl">
            Upload a receipt or invoice and let AI pull out the details. Track every
            business expense and export a clean spreadsheet at tax time.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center gap-3">
            <Link href="/sign-up">
              <Button size="lg" className="w-full sm:w-auto" data-testid="cta-sign-up">
                Create free account
              </Button>
            </Link>
            <Link href="/sign-in">
              <Button size="lg" variant="outline" className="w-full sm:w-auto" data-testid="cta-sign-in">
                I already have an account
              </Button>
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            10 free scans every month. No credit card required.
          </p>
        </section>

        <section className="pb-24 grid gap-6 md:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-lg border border-border bg-card p-6 text-left"
            >
              <div className="h-10 w-10 rounded-md bg-primary/5 flex items-center justify-center mb-4">
                <f.icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="text-sm font-semibold mb-1.5">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.body}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
