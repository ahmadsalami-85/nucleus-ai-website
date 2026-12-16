import { Brand } from "./brand";
export default function NotFound() {
  return (
    <>
      <header className="mast">
        <div className="wrap bar">
          <Brand />
        </div>
      </header>
      <main className="wrap questions split">
        <h1>Seite nicht gefunden</h1>
        <div>
          <a href="/" className="btn gold">
            Zur Startseite
          </a>
        </div>
      </main>
    </>
  );
}
