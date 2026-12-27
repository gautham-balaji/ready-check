/** The player's form. Not built yet: see docs/JUNIE_CHECKIN.md. */
export function CheckIn({ token }: { token: string }) {
  return (
    <main>
      <h1>The player's form goes here</h1>
      <p>{token ? "This link has a token." : "This link has no token."}</p>
    </main>
  );
}
