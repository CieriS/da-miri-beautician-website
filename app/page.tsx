import { Benefits } from "@/components/sections/benefits";
import { ChooseTreatment } from "@/components/sections/choose-treatment";
import { Contact } from "@/components/sections/contact";
import { Header } from "@/components/sections/header";
import { Hero } from "@/components/sections/hero";
import { HowItWorks } from "@/components/sections/how-it-works";
import { MobileBookingBar } from "@/components/sections/mobile-booking-bar";
import { Services } from "@/components/sections/services";
import { Testimonials } from "@/components/sections/testimonials";
import { WaxSelectionProvider } from "@/components/sections/wax-selection";
import { Waxing } from "@/components/sections/waxing";
import {
  availability,
  benefits,
  chooser,
  contact,
  hero,
  massages,
  navigation,
  offers,
  site,
  steps,
  testimonials,
  waxing,
} from "@/lib/content";
import { buildBeautySalonJsonLd, serializeJsonLd } from "@/lib/schema";

const jsonLd = buildBeautySalonJsonLd(site, offers);

export default function Home() {
  return (
    <WaxSelectionProvider content={waxing}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <Header content={navigation} />
      <main>
        <Hero content={hero} availability={availability} />
        <ChooseTreatment content={chooser} />
        <Benefits content={benefits} />
        <Services content={massages} />
        <Waxing content={waxing} />
        <HowItWorks content={steps} />
        {/* Nascosta se non ci sono recensioni: basta svuotare data/testimonials.json. */}
        {testimonials.items.length > 0 ? <Testimonials content={testimonials} /> : null}
      </main>
      <Contact content={contact} />
      <MobileBookingBar booking={navigation.mobileBooking} whatsappHint={waxing.labels.whatsappHint} />
    </WaxSelectionProvider>
  );
}
