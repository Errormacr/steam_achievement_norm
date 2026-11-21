import React from 'react';
import { GameDataRow } from '../types';
import GameCard from './GameCard';

interface GameListProps {
  games: GameDataRow[];
  lastElementRef: (node: Element) => void;
  onGameOpen: () => void;
}

export function GameList ({ games, lastElementRef, onGameOpen }: Readonly<GameListProps>) {
  return (
    <div className="games-container">
      {games.map((game, index) => (
        <div
          key={game.appid}
          ref={index === games.length - 1 ? lastElementRef : undefined}
          style={{ width: 'fit-content', justifySelf: 'center', maxWidth: '100%' }}
        >
          <GameCard appid={game.appid} backWindow="Games" onOpen={onGameOpen} />
        </div>
      ))}
    </div>
  );
}
