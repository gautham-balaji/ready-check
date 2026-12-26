import { ROLES, type PracticeItem, type Role } from "../rules";
import { gameName, list, roleName } from "./words";

export function Practice({ lists }: { lists: Record<Role, PracticeItem[]> }) {
  return (
    <section className="practice">
      <h2>What each player should practise before this series</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Player</th>
            <th scope="col">Practise</th>
            <th scope="col">Ask about</th>
          </tr>
        </thead>
        <tbody>
          {ROLES.map((role) => (
            <tr key={role}>
              <th scope="row">{roleName[role]}</th>
              <td>
                <Items items={lists[role].filter((i) => i.todo === "practise")} empty="Nothing needed" />
              </td>
              <td>
                <Items items={lists[role].filter((i) => i.todo === "ask")} empty="Everything is rated" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Items({ items, empty }: { items: PracticeItem[]; empty: string }) {
  if (!items.length) return <span className="none">{empty}</span>;
  return (
    <ul>
      {items.map((item) => (
        <li key={item.champion}>
          <strong>{item.champion}</strong> {item.isPick ? "for" : "as a backup in"}{" "}
          {list(item.games.map(gameName))}
        </li>
      ))}
    </ul>
  );
}
