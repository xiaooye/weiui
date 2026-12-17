import { Header } from "../components/chrome/Header";
import { Comparison } from "../components/landing/Comparison";
import { Footer } from "../components/landing/Footer";
import { Hero } from "../components/landing/Hero";
import { InstallSnippet } from "../components/landing/InstallSnippet";
import { LiveShowcase } from "../components/landing/LiveShowcase";
import { ValueProps } from "../components/landing/ValueProps";

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <ValueProps />
        <LiveShowcase />
        <Comparison />
        <InstallSnippet />
      </main>
      <Footer />
    </>
  );
}
