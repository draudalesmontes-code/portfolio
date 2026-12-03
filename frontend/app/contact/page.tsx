import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  BadgeCheck,
  Download,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Contact | Diego Raudales",
  description: "How to reach Diego Raudales, plus his CV in English and Spanish.",
};

// Kept in sync with the CVs in public/cv.
const CONTACT = {
  email: "draudalesmontes@gmail.com",
  phoneDisplay: "+34 610 587 386",
  phoneHref: "tel:+34610587386",
  location: "Madrid, Spain",
  linkedin: "https://linkedin.com/in/diego-raudales",
  github: "https://github.com/draudalesmontes-code",
  workAuthorization:
    "Spanish citizen with the right to work anywhere in the EU. No sponsorship required.",
};

const CVS = [
  {
    href: "/cv/Diego_Raudales_CV_EN.pdf",
    label: "CV (English)",
  },
  {
    href: "/cv/Diego_Raudales_CV_ES.pdf",
    label: "CV (Español)",
  },
];

type ContactRowProps = {
  icon: ReactNode;
  label: string;
  children: ReactNode;
};

function ContactRow({ icon, label, children }: ContactRowProps) {
  return (
    <li className="flex items-start gap-4 rounded-2xl bg-white/60 px-4 py-3 ring-1 ring-white/60">
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 via-fuchsia-500 to-violet-500 text-white">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <div className="break-words text-sm font-medium text-foreground/90">
          {children}
        </div>
      </div>
    </li>
  );
}

const linkClass = "underline-offset-4 hover:underline";

export default function ContactPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#e7e1d8] px-6 py-20">
      {/* organic animated background blobs */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="animate-blob-drift absolute -top-24 -left-24 h-96 w-96 rounded-full bg-rose-300/40 blur-3xl" />
        <div className="animate-blob-drift absolute top-1/3 -right-20 h-[28rem] w-[28rem] rounded-full bg-violet-300/40 blur-3xl [animation-delay:-6s]" />
        <div className="animate-blob-drift absolute -bottom-28 left-1/4 h-96 w-96 rounded-full bg-amber-300/40 blur-3xl [animation-delay:-12s]" />
      </div>

      <div className="relative z-10 flex w-full max-w-lg flex-col items-center gap-8">
        {/* floating title card */}
        <Card className="animate-card-float-delayed w-fit rounded-full border-0 bg-white/60 px-8 py-4 shadow-xl ring-1 ring-white/50 backdrop-blur-xl">
          <h1 className="bg-gradient-to-r from-rose-500 via-fuchsia-500 to-violet-500 bg-clip-text text-2xl font-bold tracking-tight text-transparent">
            Contact me
          </h1>
        </Card>

        {/* floating details card */}
        <Card className="animate-card-float w-full rounded-3xl border-0 bg-white/55 p-2 shadow-2xl ring-1 ring-white/50 backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-foreground/90">
              Let&apos;s get in touch
            </CardTitle>
            <CardDescription>
              Email is the fastest way to reach me. My CV is available in
              English and Spanish.
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-6">
            <ul className="flex flex-col gap-3">
              <ContactRow icon={<Mail className="size-4" />} label="Email">
                <a href={`mailto:${CONTACT.email}`} className={linkClass}>
                  {CONTACT.email}
                </a>
              </ContactRow>
              <ContactRow icon={<Phone className="size-4" />} label="Phone">
                <a href={CONTACT.phoneHref} className={linkClass}>
                  {CONTACT.phoneDisplay}
                </a>
              </ContactRow>
              <ContactRow icon={<MapPin className="size-4" />} label="Location">
                {CONTACT.location}
              </ContactRow>
              <ContactRow
                icon={<ExternalLink className="size-4" />}
                label="LinkedIn"
              >
                <a
                  href={CONTACT.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  linkedin.com/in/diego-raudales
                </a>
              </ContactRow>
              <ContactRow
                icon={<ExternalLink className="size-4" />}
                label="GitHub"
              >
                <a
                  href={CONTACT.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  github.com/draudalesmontes-code
                </a>
              </ContactRow>
              <ContactRow
                icon={<BadgeCheck className="size-4" />}
                label="Work authorization"
              >
                {CONTACT.workAuthorization}
              </ContactRow>
            </ul>

            <div className="flex flex-col gap-3 sm:flex-row">
              {CVS.map((cv) => (
                <a
                  key={cv.href}
                  href={cv.href}
                  download
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-violet-500 px-4 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90"
                >
                  <Download className="size-4" />
                  {cv.label}
                </a>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
