import ItemsApp from "./ItemsApp";

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      <h1 className="text-2xl font-bold">This week</h1>
      <ItemsApp />
    </main>
  );
}
