import ServiceDesk from "@/components/ServiceDesk";
import GuestResume from "@/components/GuestResume";
import CustomerHelp from "@/components/CustomerHelp";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import {
  BUSINESS_ADDRESS,
  BUSINESS_PHONE,
  MAP_URL,
  WHATSAPP_URL,
} from "@/lib/business";

import {
  ArrowRight,
  ArrowUpRight,
  GraduationCap,
  BookOpen,
  Globe2,
  CheckCircle2,
  Truck,
  ChevronRight,
  Search,
  Headset,
  MapPin,
  Phone,
  MessageCircle,
  Printer,
  FileCheck2,
} from "lucide-react";

const services = [
  { title: "NERD registration", description: "Full-time, part-time, distance learning and more", href: "/services?q=NERD", icon: FileCheck2 },
  { title: "Transcript application", description: "Student, local, international and WES copies", href: "/services?q=Transcript", icon: GraduationCap },
  { title: "NYSC assistance", description: "Registration, exemption and exclusion guidance", href: "/services?q=NYSC", icon: Globe2 },
  { title: "Certificates & verification", description: "Find the correct records service", href: "/services?q=Certificate", icon: BookOpen },
  { title: "DLC services", description: "Course materials, admission and registration", href: "/services?category=ui-dlc", icon: Truck },
];

const audiences = [
  {
    title: "Other schools",
    description: "Academic services beyond UI.",
    icon: GraduationCap,
    href: "/services?category=other-institutions",
  },
  {
    title: "DLC course materials",
    description: "Delivery anywhere in Nigeria or shop pickup.",
    icon: Truck,
    href: "/request?service=ui-dlc&item=Course%20materials",
  },
  {
    title: "Educational consultancy",
    description: "Admission guidance and academic advice.",
    icon: BookOpen,
    href: "/request?service=consultancy&ask=1",
  },
  {
    title: "International clients",
    description: "Transcripts and credential support from abroad.",
    icon: Globe2,
    href: "/services?q=Transcript",
  },
];

const steps = [
  {
    title: "Choose your service",
    description:
      "Explore our available services and identify the assistance you need.",
    icon: Search,
  },
  {
    title: "Speak with our team",
    description: "Confirm your requirements, applicable fees and next steps.",
    icon: Headset,
  },
  {
    title: "Get assistance",
    description:
      "Receive support and guidance throughout your service process.",
    icon: FileCheck2,
  },
];

export default function Home() {
  return (
    <>
      <Navbar />

      <main>
        <GuestResume/>
        {/* Hero section */}
        <section className="relative overflow-hidden bg-[#102E3B] text-white">
          <div className="pointer-events-none absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-20 -top-20 h-[350px] w-[350px] rounded-full border border-white/10" />

          <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-5 py-10 sm:gap-12 sm:py-20 md:py-28 lg:grid-cols-[1.2fr_0.8fr] lg:px-8">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-4 py-2 text-xs font-medium text-[#E8CB81]">
                <Globe2 size={15} />
                Serving Nigeria and beyond
              </div>

              <h1 className="max-w-3xl text-4xl font-bold leading-[1.15] tracking-tight sm:text-5xl lg:text-6xl">
                Your academic journey,{" "}
                <span className="text-[#E8CB81]">made easier.</span>
              </h1>

              <p className="mt-4 max-w-xl text-base leading-7 text-slate-300 md:text-lg">
                Academic, professional and digital services for students,
                graduates, businesses and international clients. Get the
                assistance you need, wherever you are.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-2 sm:flex sm:gap-3">
                <a
                  href="/services"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-3 py-3 text-center text-sm font-semibold text-[#102E3B] transition hover:bg-[#E8CB81] sm:px-6 sm:py-4 sm:text-base"
                >
                  Browse all services
                  <ArrowRight size={19} className="shrink-0" />
                </a>

                <a
                  href="/services?q=NERD"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/60 px-3 py-3 text-center text-sm font-semibold text-[#E8CB81] transition hover:bg-white/10 sm:px-6 sm:py-4 sm:text-base"
                >
                  NERD registration
                  <ArrowUpRight size={18} className="shrink-0" />
                </a>
              </div>

              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-300">
                {["Students & graduates", "Local & international clients"].map(
                  (item) => (
                    <div key={item} className="flex items-center gap-2">
                      <CheckCircle2 size={17} className="text-[#E8CB81]" />
                      {item}
                    </div>
                  ),
                )}
              </div>
            </div>

            {/* Quick service navigation */}
            <div className="rounded-2xl bg-white p-6 text-[#102E3B] shadow-2xl sm:p-8">
              <h2 className="text-2xl font-bold">Popular services</h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Select a service, then choose the institution that applies to you.
              </p>

              <div className="mt-6 space-y-3">
                {services.map((service) => {
                  const Icon = service.icon;

                  return (
                    <a
                      key={service.title}
                      href={service.href}
                      className="group flex items-center gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-[#D4AF37] hover:bg-[#FAF8F4]"
                    >
                      <div className="rounded-lg bg-[#F5F1E6] p-3 text-[#A1843C]">
                        <Icon size={21} />
                      </div>

                      <span className="min-w-0 flex-1 text-sm">
                        <span className="block font-semibold">{service.title}</span>
                        <span className="mt-1 block text-xs leading-4 text-slate-500">{service.description}</span>
                      </span>

                      <ChevronRight
                        size={18}
                        className="text-slate-400 transition group-hover:translate-x-1"
                      />
                    </a>
                  );
                })}
              </div>

              <a
                href="/services"
                className="mt-6 flex items-center justify-center gap-2 text-sm font-semibold text-[#102E3B] hover:text-[#A1843C]"
              >
                View all services
                <ArrowRight size={16} />
              </a>
            </div>
          </div>
        </section>
        <div className="mx-auto max-w-7xl px-5 pt-6"><CustomerHelp home askHref="/request?ask=1"/></div>

        <section className="bg-white border-b border-slate-200">
          <div className="mx-auto max-w-7xl grid gap-4 p-5 md:grid-cols-3 md:py-7 lg:px-8">
            {[
              {
                Icon: Printer,
                title: "Send a printing job",
                desc: "Choose paper, copies and finishing",
                href: "/request?service=digital-services&item=Printing",
              },
              {
                Icon: Search,
                title: "Track your request",
                desc: "Check status with a private code",
                href: "/track",
              },
              {
                Icon: MapPin,
                title: "Visit our cybercafé",
                desc: "Shop 1, Student Union Business Hub",
                href: MAP_URL,
              },
            ].map(({ Icon, title, desc, href }) => (
              <Link
                href={href}
                key={title}
                className="group flex items-center gap-4 rounded-xl border border-slate-200 p-4 hover:border-[#D4AF37] hover:bg-[#FAF8F4]"
              >
                <Icon className="shrink-0 text-[#A1843C]" size={25} />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{title}</span>
                  <span className="block text-sm text-slate-500">{desc}</span>
                </span>
                <ChevronRight size={18} className="shrink-0" />
              </Link>
            ))}
          </div>
        </section>
        {/* Audience section */}
        <section id="audience" className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {audiences.map((audience) => {
                const Icon = audience.icon;

                return (
                  <a
                    href={audience.href}
                    key={audience.title}
                    className="flex items-start gap-4 rounded-xl transition hover:bg-[#FAF8F4]"
                  >
                    <div className="rounded-xl bg-[#F5F1E6] p-3 text-[#A1843C]">
                      <Icon size={24} />
                    </div>

                    <div>
                      <h3 className="font-bold text-[#102E3B]">
                        {audience.title}
                      </h3>

                      <p className="mt-1 text-sm leading-6 text-slate-500">
                        {audience.description}
                      </p>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </section>

        {/* Services section */}
        <ServiceDesk />

        {/* How it works */}
        <section id="how-it-works" className="bg-white py-20 md:py-24">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="mb-12 text-center">
              <p className="text-xs font-bold uppercase tracking-widest text-[#A1843C]">
                How It Works
              </p>

              <h2 className="mt-3 text-3xl font-bold text-[#102E3B] md:text-4xl">
                Getting assistance is simple.
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {steps.map((step, index) => {
                const Icon = step.icon;

                return (
                  <div
                    key={step.title}
                    className="rounded-2xl border border-slate-200 p-8"
                  >
                    <div className="flex items-center justify-between">
                      <div className="rounded-xl bg-[#F5F1E6] p-4 text-[#A1843C]">
                        <Icon size={27} />
                      </div>

                      <span className="text-sm font-medium text-slate-400">
                        Step {index + 1}
                      </span>
                    </div>

                    <h3 className="mt-6 text-xl font-bold text-[#102E3B]">
                      {step.title}
                    </h3>

                    <p className="mt-3 text-sm leading-7 text-slate-500">
                      {step.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* International services */}
        <section className="bg-white px-5 pb-20 lg:px-8">
          <div className="mx-auto grid max-w-7xl items-center gap-8 rounded-3xl bg-[#102E3B] p-8 text-white md:grid-cols-2 md:p-14">
            <div>
              <Globe2 size={42} className="mb-6 text-[#E8CB81]" />

              <h2 className="text-3xl font-bold leading-tight md:text-4xl">
                In Nigeria or abroad, we are here to assist.
              </h2>

              <p className="mt-5 leading-8 text-slate-300">
                Get guidance with academic records, certificate verification,
                educational applications and other documentation requirements,
                wherever you live.
              </p>

              <a
                href="/services?q=Transcript"
                className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] px-6 py-4 font-semibold text-[#102E3B] transition hover:bg-[#E8CB81]"
              >
                International Services
                <ArrowRight size={18} />
              </a>
            </div>

            <div className="space-y-4">
              {[
                "Academic transcript assistance",
                "International credential evaluation guidance",
                "Certificate verification assistance",
                "Educational consultancy",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4"
                >
                  <CheckCircle2 size={21} className="shrink-0 text-[#E8CB81]" />
                  <span className="text-sm text-slate-200">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#0A202A] text-slate-400">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-3 lg:px-8">
          <div>
            <h2 className="text-xl font-bold text-white">
              Glorious Twins Ltd.
            </h2>

            <p className="mt-4 max-w-sm text-sm leading-7">
              Academic, professional and digital services for individuals in
              Nigeria and beyond.
            </p>
          </div>

          <div>
            <h3 className="mb-4 font-semibold text-white">Quick Links</h3>

            <div className="flex flex-col gap-3 text-sm">
              <Link href="/services">All services</Link>
              <Link href="/services?q=NERD">NERD registration</Link>
              <Link href="/#audience">Who We Serve</Link>
              <Link href="/request?service=consultancy&ask=1">Consultancy</Link>
              <Link href="/#how-it-works">How It Works</Link>
              <Link href="/track">Track your request</Link>
              <Link href="/staff">Staff sign in</Link>
            </div>
          </div>

          <div>
            <h3 className="mb-4 font-semibold text-white">Location</h3>

            <address className="text-sm not-italic leading-7">
              {BUSINESS_ADDRESS}
            </address>
            <a
              className="mt-3 flex items-center gap-2 text-white hover:underline"
              href={"tel:+" + BUSINESS_PHONE}
            >
              <Phone size={16} /> +234 802 298 2121
            </a>
            <a
              className="mt-3 flex items-center gap-2 text-white hover:underline"
              href={MAP_URL}
              target="_blank"
              rel="noreferrer"
            >
              <MapPin size={16} /> Get directions
            </a>
            <a
              className="mt-3 flex items-center gap-2 text-white hover:underline"
              href={WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={16} /> WhatsApp us
            </a>

            <p className="mt-4 text-xs leading-6">
              Glorious Twins Ltd is an independent service business and not an
              official university or government portal.
            </p>
          </div>
        </div>

        <div className="border-t border-white/10 px-5 py-5 text-center text-xs">
          &copy; {new Date().getFullYear()} Glorious Twins Ltd. All rights
          reserved.
        </div>
      </footer>
      <a
        aria-label="Contact Glorious Twins on WhatsApp"
        title="Contact on WhatsApp"
        href={WHATSAPP_URL}
        target="_blank"
        rel="noreferrer"
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#087B55] text-white shadow-xl transition hover:-translate-y-1"
      >
        <MessageCircle size={28} />
      </a>
    </>
  );
}
