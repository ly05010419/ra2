import { sunlight } from '../../render/uniforms.js'
import { buildStandards } from '../buildings/architecture/standards.js'
import './buildings.js'
import './boats.js'
import './forecourt.js'
import './power.js'
import './fleet.js'
buildStandards()

// Light the east-facing yard from above the factory side of the road.
sunlight.value.set(-0.64, 1.05)
