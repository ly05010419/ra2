// Architectural fittings in world units. They join the same instance batches
// as the building shells, so all of them cast shadows in both views. The
// section modules run in this fixed order; see ./architecture/shared.js for
// the palette and helper builders.
import './architecture/power-plants.js'
import './architecture/industrial-halls.js'
import './architecture/refinery.js'
import './architecture/dormitories.js'
import { buildStandards } from './architecture/standards.js'
buildStandards()
