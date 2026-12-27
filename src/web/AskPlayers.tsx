import { useState } from "react";
import { ROLES, type Role } from "../rules";
import type { CheckIns } from "./useCheckIns";
import { roleName } from "./words";

interface Props {
  checkIns: CheckIns | null;
  problem: string | null;
  busy: boolean;
  onStart: () => void;
}

const clock = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

export function AskPlayers({ checkIns, problem, busy, onStart }: Props) {
  return (
    <section className="ask">
      <h2>Ask your players</h2>
      <p>
        Each player gets a private link and rates only their own champions. You see every answer. They can't
        see each other's.
      </p>
      {problem && (
        <p className="error" role="alert">
          {problem}
        </p>
      )}
      {checkIns ? (
        <Links {...checkIns} />
      ) : (
        <div className="actions">
          <button type="button" className="primary" disabled={busy} onClick={onStart}>
            Make five links
          </button>
        </div>
      )}
    </section>
  );
}

function Links({ players, answers }: CheckIns) {
  const [copied, setCopied] = useState<Role | null>(null);
  const linkTo = (role: Role) => `${location.origin}/checkin#${players[role]}`;
  const copy = (role: Role) => navigator.clipboard.writeText(linkTo(role)).then(() => setCopied(role), () => setCopied(null));

  return (
    <>
      <table>
        <thead>
          <tr>
            <th scope="col">Player</th>
            <th scope="col">Answer</th>
            <th scope="col">Link</th>
          </tr>
        </thead>
        <tbody>
          {ROLES.map((role) => {
            const answer = answers[role];
            const name = roleName[role];
            return (
              <tr key={role}>
                <th scope="row">{name}</th>
                <td>
                  {answer ? (
                    `Answered at ${clock.format(new Date(answer.answeredAt))}`
                  ) : (
                    <span className="none">Not yet, using sample ratings</span>
                  )}
                </td>
                <td>
                  <div className="link">
                    <a href={linkTo(role)} target="_blank" rel="noreferrer" aria-label={`Open the ${name.toLowerCase()} form`}>
                      Open form
                    </a>
                    {/* Browsers only allow copying on https and localhost. */}
                    {navigator.clipboard && (
                      <button type="button" aria-label={`Copy the ${name.toLowerCase()} link`} onClick={() => copy(role)}>
                        {copied === role ? "Copied" : "Copy link"}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="none">
        Bookmark this page to come back to it, and keep its address to yourself. The links stop working after
        about 30 days.
      </p>
    </>
  );
}
