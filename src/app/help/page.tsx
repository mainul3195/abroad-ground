import type { Metadata } from "next";
import Link from "next/link";
import { HelpForm } from "@/components/HelpForm";
import { CONTACT } from "@/lib/seo";

export const metadata: Metadata = { title: "Get help with your application", description: "Tell us your target university and programme, and we help you with your study abroad application: choices, funding, documents and forms." };

export default function HelpPage() {
  return (
    <div className="wrap pt-6">
      <h1 className="max-w-[20ch] text-[clamp(1.9rem,4.6vw,3.4rem)]">Get help with your application</h1>
      <p className="mt-4 max-w-[62ch] text-lg">Tell us where you want to study and what you are stuck on. The form writes an email for you to send, and we reply to it.</p>
      <div className="mt-8"><HelpForm /></div>
      <div className="mt-14 grid max-w-[62rem] gap-x-12 gap-y-10 sm:grid-cols-2 [&_h2]:text-2xl [&_ul]:mt-3 [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-2 [&_ul]:pl-5">
        <section>
          <h2>What we do</h2>
          <ul>
            <li>Help you choose universities, courses and funding</li>
            <li>Check your documents against the official list</li>
            <li>Give feedback on the statement you wrote</li>
            <li>Go through the application form with you</li>
          </ul>
        </section>
        <section>
          <h2>What stays with you</h2>
          <ul>
            <li>You hold the account and password, and you press submit</li>
            <li>You write your own statement. Universities can reject one written by someone else</li>
            <li>Visa advice comes from the embassy or a licensed adviser</li>
            <li>Nobody can promise a place, a scholarship or a visa, and we do not</li>
          </ul>
        </section>
        <section className="sm:col-span-2">
          <h2>Before you send</h2>
          <ul>
            <li>Asking is free. If any help has a price, we tell you before you decide.</li>
            <li>This page does not store or send your answers. They reach us only when you send the email.</li>
            <li>We use your email only to answer you. Ask us to delete it at any time.</li>
            <li>Our only address is <a className="link" href={`mailto:${CONTACT}`}>{CONTACT}</a>. Do not trust anyone who writes in our name from another one.</li>
          </ul>
          <p className="mt-5">Rather do it yourself? Start with <Link className="link" href="/prepare">how to apply, step by step</Link>.</p>
        </section>
      </div>
    </div>
  );
}
