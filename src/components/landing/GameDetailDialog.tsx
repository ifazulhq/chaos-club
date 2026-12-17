"use client";

import { Check, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";

import { GameArt } from "@/components/landing/GameArt";
import type { Game } from "@/games/registry";

type GameDetailDialogProps = {
  game: Game | null;
  onClose: () => void;
};

export function GameDetailDialog({ game, onClose }: GameDetailDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (game && !dialog.open) {
      dialog.showModal();
      document.body.style.overflow = "hidden";
    } else if (!game && dialog.open) {
      dialog.close();
      document.body.style.overflow = "";
    }
  }, [game]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    const handleCancel = (event: Event) => {
      event.preventDefault();
      onClose();
    };

    dialog.addEventListener("cancel", handleCancel);
    return () => {
      dialog.removeEventListener("cancel", handleCancel);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      className="game-dialog"
      aria-labelledby="game-dialog-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {game && (
        <div className={`game-dialog-inner tone-${game.tone}`}>
          <button
            type="button"
            className="game-dialog-close"
            onClick={onClose}
            aria-label="Close game details"
          >
            <X aria-hidden="true" className="size-4" />
          </button>

          <div className="game-dialog-art">
            <GameArt game={game} />
          </div>

          <div className="game-dialog-copy">
            <p className="dialog-kicker">
              {game.index} — {game.meta}
            </p>
            <h2 id="game-dialog-title" className="dialog-title">
              {game.name}
            </h2>
            <p className="dialog-description">{game.description}</p>

            <ul className="dialog-rules">
              {game.rules.map((rule) => (
                <li key={rule}>
                  <span className="dialog-check" aria-hidden="true">
                    <Check className="size-3" />
                  </span>
                  {rule}
                </li>
              ))}
            </ul>

            <div className="dialog-meta">
              <span>{game.players}</span>
              <span>{game.duration}</span>
            </div>

            <Link
              href={`/create-room?game=${game.slug}`}
              className="btn btn-primary w-full sm:w-auto"
            >
              Create a room with this game
            </Link>
            <p className="dialog-footnote">
              Pick it from the lobby. You can change games between rounds.
            </p>
          </div>
        </div>
      )}
    </dialog>
  );
}
