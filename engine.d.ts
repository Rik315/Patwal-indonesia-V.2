declare module 'virtual:patwal' {
  type Vehicle = [string, string, number, number, number, number]
  export const cfg: {
    pat: number
    car: number[]
    vip: number
    mission: number
    sky: number
    city: number
    origin: number
    rain: boolean
    timed: boolean
    name: string
    xp: number
    cash: number
    history: ResultRow[]
    colors: string[]
    plateIndex: number[]
    numbers: string[]
    quality: number
    sound: number
    density: number
    assist: boolean
    voices: boolean
    subs: boolean
    detail: number
  }
  export const fleets: Vehicle[][],
    people: string[][],
    origins: string[][],
    cities: string[],
    missions: [string, number[][], string][],
    plateTypes: string[][]
  export function vehicle(): Vehicle
  export function plate(): string
  export function emergency(): boolean
  export function changeCity(): void
  export function buildPerson(i: number): import('three').Group
  export function menu(): void
  export function startGame(): void
  export function full(): void
  export function tour():void
  export function cinema(): void
  export function save(): void
}
type ResultRow = {
  name: string
  city: number
  role: number
  mission: number
  score: number
  time: number
  stars: number
  timed: boolean
  assisted: boolean
  trip: string
}
