export type GameState = 'START' | 'PLAYING' | 'GAMEOVER';

export type Direction = 'x' | 'z';

export interface BlockItem {
  mesh: import('three').Mesh;
  x: number;
  z: number;
  w: number;
  d: number;
  y: number;
}

export interface MovingBlock {
  mesh: import('three').Mesh;
  x: number;
  z: number;
  w: number;
  d: number;
  y: number;
  dirStep: number;
}

export interface FallingBlock {
  mesh: import('three').Mesh;
  vy: number;
  vx: number;
  vz: number;
  rotX: number;
  rotY: number;
  rotZ: number;
}

export interface GameTheme {
  id: string;
  name: string;
  getCubeColor: (index: number) => string;
  getBgColor: (index: number) => string;
}
