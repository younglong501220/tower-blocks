import * as THREE from 'three';
import { GameTheme } from '../types';

export const THEMES: GameTheme[] = [
  {
    id: 'classic',
    name: '經典柔和',
    getCubeColor: (index: number) => {
      const hue = (index * 4 + 180) % 360;
      return `hsl(${hue}, 70%, 65%)`;
    },
    getBgColor: (index: number) => {
      const hue = (index * 4 + 180) % 360;
      return `hsl(${hue}, 40%, 82%)`;
    },
  },
  {
    id: 'sunset',
    name: '落日霞光',
    getCubeColor: (index: number) => {
      const hue = (index * 5 + 320) % 360;
      return `hsl(${hue}, 80%, 68%)`;
    },
    getBgColor: (index: number) => {
      const hue = (index * 5 + 320) % 360;
      return `hsl(${hue}, 45%, 86%)`;
    },
  },
  {
    id: 'aurora',
    name: '極光幻境',
    getCubeColor: (index: number) => {
      const hue = (index * 6 + 140) % 360;
      return `hsl(${hue}, 75%, 62%)`;
    },
    getBgColor: (index: number) => {
      const hue = (index * 6 + 140) % 360;
      return `hsl(${hue}, 35%, 80%)`;
    },
  },
  {
    id: 'cyber',
    name: '夜幕霓虹',
    getCubeColor: (index: number) => {
      const hue = (index * 6 + 260) % 360;
      return `hsl(${hue}, 85%, 60%)`;
    },
    getBgColor: (index: number) => {
      const hue = (index * 6 + 260) % 360;
      return `hsl(${hue}, 30%, 18%)`;
    },
  },
];

export function getThreeColor(cssColor: string): THREE.Color {
  return new THREE.Color(cssColor);
}
