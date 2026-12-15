// Populate the site before calibration, batching and shadow baking run.
import './world/layout.js'
import { soviet } from './faction.js'

if (soviet) await import('./world/soviet/index.js')
else await import('./world/allies.js')
await import('./main.js')
