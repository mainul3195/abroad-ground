import { cardNamed, cards, paint } from "@/lib/share-image";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => cards.map(({ name }) => ({ file: `${name}.png` }));

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const card = cardNamed((await params).file.replace(/\.png$/, ""));
  return card ? paint(card) : new Response(null, { status: 404 });
}
