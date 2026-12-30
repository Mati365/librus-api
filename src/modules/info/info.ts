import type { OrMissing } from '../../types/index.js'
import type { AccountInfo, GradeDetails, Notifications, SubjectGrades, SubjectPointGrades } from './types.js'
import { Resource } from '../resource.js'
import { parseAccount } from './account-parser.js'
import { parseGradeDetails } from './grade-details-parser.js'
import { parsePointGrades } from './point-grades-parser.js'
import { SubjectGradesParser } from './subject-grades-parser.js'

const GRADES_TABLE = 'table.decorated.stretch:eq(1)'
// Hidden rows with details have an id.
const POINT_GRADES_ROW = 'tr:not([id]):has(> td > img[id^="przedmioty_OP_"])'
const GRADES_ROW = 'tr[class^=\'line\']:not([name])'

/** Grades, the account and the start page */
export class Info extends Resource {
  /**
   * Get counters of news from the top menu.
   *
   * @see https://synergia.librus.pl/uczen_index
   * @returns Counters, `undefined` when the menu is missing
   */
  async getNotifications(): Promise<Notifications> {
    const counters = await this.api._mapper(
      'uczen_index',
      '#graphic-menu ul li',
      ($, item) => $(item).text().replace(/\D+/g, '') || '0',
    )

    const [, grades, absence, inbox, announcements, calendar, homework] = counters.map(Number)

    return {
      grades,
      absence,
      inbox,
      announcements,
      calendar,
      homework,
    } as Notifications
  }

  /**
   * Get information about the student and the account.
   *
   * @see https://synergia.librus.pl/informacja
   * @returns Account, with empty texts for missing information
   */
  getAccountInfo(): Promise<OrMissing<AccountInfo>> {
    return this.api._singleMapper('informacja', 'html', parseAccount)
  }

  /**
   * Get details of a grade.
   *
   * @see https://synergia.librus.pl/przegladaj_oceny/szczegoly
   * @param gradeId Grade ID
   * @returns Details, or 0 when there is no such grade
   */
  getGrade(gradeId: number | string): Promise<OrMissing<GradeDetails>> {
    return this.api._singleMapper(
      `przegladaj_oceny/szczegoly/${gradeId}`,
      '.container-background table.decorated.medium.center tbody',
      parseGradeDetails,
    )
  }

  /**
   * Get details of a point grade.
   *
   * @see https://synergia.librus.pl/przegladaj_oceny_punktowe/szczegoly
   * @param gradeId Grade ID
   * @returns Details, or 0 when there is no such grade
   */
  getPointGrade(gradeId: number | string): Promise<OrMissing<GradeDetails>> {
    return this.api._singleMapper(
      `przegladaj_oceny_punktowe/szczegoly/${gradeId}`,
      '.container-background table.decorated.medium.center',
      parseGradeDetails,
    )
  }

  /**
   * Get the lucky number.
   *
   * @see https://synergia.librus.pl/uczen_index
   * @returns Number, or 0 when it is not announced
   */
  getLuckyNumber(): Promise<number> {
    return this.api._singleMapper('uczen_index', '.luckyNumber', ($, element) => {
      const [digits = '0'] = $(element).text().match(/\d+/) ?? []

      return Number.parseInt(digits)
    })
  }

  /**
   * Get grades from all subjects.
   *
   * @see https://synergia.librus.pl/przegladaj_oceny/uczen
   * @returns Subjects with grades
   */
  getGrades(): Promise<SubjectGrades[]> {
    return this.api._mapper(
      'przegladaj_oceny/uczen',
      `${GRADES_TABLE} > tbody > ${GRADES_ROW},${GRADES_TABLE} > ${GRADES_ROW}`,
      ($, row) => new SubjectGradesParser($, row).parse(),
    )
  }

  /**
   * Get point grades from all subjects. Only some schools use them.
   *
   * @see https://synergia.librus.pl/przegladaj_oceny/uczen
   * @returns Subjects with point grades
   */
  getPointGrades(): Promise<SubjectPointGrades[]> {
    return this.api._mapper('przegladaj_oceny/uczen', POINT_GRADES_ROW, parsePointGrades)
  }
}
