import type { AbsenceDetails, Absences } from './types.js'
import { Resource } from '../resource.js'
import { parseAbsenceDetails } from './absence-details-parser.js'
import { AbsencesParser } from './absences-parser.js'

/** Attendance of the student */
export class Absence extends Resource {
  /**
   * Get details of an absence.
   *
   * @see https://synergia.librus.pl/przegladaj_nb/szczegoly
   * @param id Absence ID
   * @returns Details, rejects when there is no such absence
   */
  async getAbsence(id: number | string): Promise<AbsenceDetails> {
    const absence = await this.api._singleMapper(
      `przegladaj_nb/szczegoly/${id}`,
      'table.decorated tbody',
      parseAbsenceDetails,
    )

    if (!absence) {
      throw new TypeError(`Absence ${id} not found`)
    }

    return absence
  }

  /**
   * Get all absences.
   *
   * @see https://synergia.librus.pl/przegladaj_nb/uczen
   * @returns Days by semester: the first one under 0 and the second one under 1
   */
  async getAbsences(): Promise<Absences> {
    const $ = await this.api._request('get', 'przegladaj_nb/uczen')

    return new AbsencesParser($).parse()
  }
}
