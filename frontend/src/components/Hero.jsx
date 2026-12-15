'use client';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import { EASE } from '@/components/motion/tokens';

/* ---------------------- Framer variants (calm, once) ---------------------- */
const fadeRise = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE.enter } },
};

const imageReveal = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE.enter } },
};

const imageFrame = 'rounded-2xl overflow-hidden shadow-lg ring-1 ring-[var(--foreground)]/5';

/* ---------------------- Landing Page ---------------------- */
export default function LandingPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen relative">
      <div>
        {/* ---------------------- Hero Section ---------------------- */}
        <section className="relative flex flex-col md:flex-row items-center h-auto md:min-h-[85vh] bg-[var(--background)] overflow-hidden pt-12 md:pt-8 pb-14 md:pb-0">
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-10 md:gap-16 items-center">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeRise}
              className="space-y-6 text-center md:text-left"
            >
              <h1 className="font-display text-[clamp(2.75rem,4.5vw+1rem,4.5rem)] font-semibold leading-[1.02] tracking-[-0.02em] text-[var(--foreground)]">
                Empowering Local <br />
                <span className="italic text-[var(--primary)]">Commerce</span>
              </h1>

              <p className="text-[var(--muted-foreground)] text-base sm:text-lg leading-relaxed max-w-md mx-auto md:mx-0">
                Gathr bridges customers, shopkeepers, and delivery heroes — creating a thriving local ecosystem built on
                trust, community, and genuine connection.
              </p>

              <a className="btn btn-lg btn-primary rounded-full px-8" href="/sign-in">
                Get Started
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </motion.div>

            <div className="flex justify-center md:justify-end">
              {/* Above the fold: no fade-in, so the hero photo isn't a late LCP */}
              <div className={`relative w-full max-w-md md:max-w-lg lg:max-w-xl ${imageFrame}`}>
                <Image
                  src="/hero_image.jpeg"
                  alt="local community market"
                  width={736}
                  height={736}
                  priority
                  sizes="(min-width: 1024px) 36rem, (min-width: 768px) 32rem, 100vw"
                  className="w-full h-[50vh] sm:h-[65vh] md:h-[75vh] object-cover object-center"
                />
              </div>
            </div>
          </div>
        </section>

        {/* ---------------------- Customers Section ---------------------- */}
        <section className="relative bg-[var(--card)] py-20 sm:py-24 md:py-28 overflow-hidden text-[var(--card-foreground)] border-y border-[var(--border)]">
          <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-10 md:gap-16 px-4 sm:px-6 lg:px-8 items-center">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.4 }}
              variants={imageReveal}
              className={`${imageFrame} order-1 md:order-none`}
            >
              <Image
                src="/customer.jpeg"
                alt="happy customers"
                width={736}
                height={1104}
                sizes="(min-width: 768px) 50vw, 100vw"
                className="w-full h-[300px] sm:h-[400px] object-cover"
              />
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeRise}
              className="space-y-5 text-center md:text-left"
            >
              <h2 className="font-display text-[clamp(2.25rem,3vw+1rem,3.25rem)] font-semibold leading-[1.08] tracking-[-0.015em]">
                For Customers
              </h2>
              <p className="text-[var(--muted-foreground)] text-base sm:text-lg leading-relaxed">
                Discover nearby stores, artisans, and fresh local finds. Gathr connects you to what’s real — no algorithms,
                no mass production — just your community delivering what you love, faster and friendlier.
              </p>
              <button
                type="button"
                onClick={() => router.push("/sign-in")}
                className="btn btn-lg btn-outline rounded-full"
              >
                Start Exploring
              </button>
            </motion.div>
          </div>
        </section>

        {/* ---------------------- Shopkeeper Section (always dark band) ---------------------- */}
        <section className="relative py-20 sm:py-24 md:py-28 overflow-hidden bg-[var(--surface-inverse)] text-[var(--surface-inverse-foreground)]">
          <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-10 md:gap-16 px-4 sm:px-6 lg:px-8 items-center">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeRise}
              className="space-y-5 text-center md:text-left"
            >
              <h2 className="font-display text-[clamp(2.25rem,3vw+1rem,3.25rem)] font-semibold leading-[1.08] tracking-[-0.015em]">
                For Shopkeepers
              </h2>
              <p className="text-base sm:text-lg leading-relaxed text-[var(--surface-inverse-muted)]">
                Showcase your products and grow your store digitally while keeping your community close. From easy
                inventory management to real-time orders — Gathr helps local businesses thrive with style.
              </p>
              <button
                type="button"
                onClick={() => router.push("/sign-in")}
                className="btn btn-lg rounded-full bg-[var(--surface-inverse-foreground)] text-[var(--surface-inverse)] hover:bg-white focus-visible:outline-[var(--surface-inverse-foreground)]"
              >
                List Your Store
              </button>
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.4 }}
              variants={imageReveal}
              className="rounded-2xl overflow-hidden shadow-xl ring-1 ring-white/10"
            >
              <Image
                src="/item_image.jpeg"
                alt="local shop items"
                width={736}
                height={736}
                sizes="(min-width: 768px) 50vw, 100vw"
                className="w-full h-[300px] sm:h-[400px] object-cover"
              />
            </motion.div>
          </div>
        </section>

        {/* ---------------------- Delivery Section ---------------------- */}
        <section className="relative py-20 sm:py-24 md:py-28 overflow-hidden bg-[var(--secondary)]">
          <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-10 md:gap-16 px-4 sm:px-6 lg:px-8 items-center">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.4 }}
              variants={imageReveal}
              className={`${imageFrame} order-1 md:order-none`}
            >
              <Image
                src="/delivery_guy.jpeg"
                alt="delivery partner"
                width={736}
                height={736}
                sizes="(min-width: 768px) 50vw, 100vw"
                className="w-full h-[300px] sm:h-[400px] object-cover"
              />
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeRise}
              className="space-y-5 text-center md:text-left"
            >
              <h2 className="font-display text-[clamp(2.25rem,3vw+1rem,3.25rem)] font-semibold leading-[1.08] tracking-[-0.015em] text-[var(--foreground)]">
                For Delivery Partners
              </h2>
              <p className="text-base sm:text-lg leading-relaxed text-[var(--muted-foreground)]">
                Become the heartbeat of local commerce. With Gathr, you deliver more than products — you deliver community
                connection. Earn flexibly, move freely, and make every trip meaningful.
              </p>
              <button
                type="button"
                onClick={() => router.push("/sign-in")}
                className="btn btn-lg btn-primary rounded-full"
              >
                Join the Fleet
              </button>
            </motion.div>
          </div>
        </section>

      </div>
    </div>
  );
}
