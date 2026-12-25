export type UIState = 'MAIN_MENU' | 'MISSION_SELECT' | 'PLAYING' | 'PAUSED' | 'MISSION_COMPLETE' | 'GAME_COMPLETE' | 'RUN' | 'RUN_PAUSE' | 'RUN_RESULT' | 'RUN_GUIDE' | 'TRIAL_RESULT' | 'TRACKS'

/** Owns visibility and interaction for every top-level game screen and HUD panel. */
export class UIStateManager {
  private state: UIState = 'MAIN_MENU'
  private activeMission = 1
  private readonly root: HTMLElement
  private readonly panels: HTMLElement[]

  constructor(root: HTMLElement) {
    this.root = root
    this.panels = Array.from(root.querySelectorAll<HTMLElement>('[data-ui-panel]'))
  }

  get currentState() { return this.state }
  get mission() { return this.activeMission }

  setState(state: UIState, mission = this.activeMission) {
    this.state = state
    this.activeMission = mission
    this.root.dataset.uiState = state
    this.root.classList.toggle('playing', state === 'PLAYING')
    for (const panel of this.panels) {
      const missionMatches = panel.dataset.mission === undefined || Number(panel.dataset.mission) === mission
      const visible = panel.dataset.uiPanel === state && missionMatches
      panel.hidden = !visible
      panel.inert = !visible
      panel.setAttribute('aria-hidden', String(!visible))
    }
  }
}
