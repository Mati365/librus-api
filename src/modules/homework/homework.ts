import type { OrMissing } from '../../types/index.js'
import type { HomeworkDetails, HomeworkEntry, Subject } from './types.js'
import { createForm } from '../../utils/form.js'
import { Resource } from '../resource.js'
import { parseHomework } from './homework-entry-parser.js'

/** Homework of the student */
export class Homework extends Resource {
  /**
   * List subjects which homework can be filtered by.
   *
   * @see https://synergia.librus.pl/moje_zadania
   * @returns Subjects
   */
  listSubjects(): Promise<Subject[]> {
    return this.api._mapper(
      'moje_zadania',
      'form#formFiltrZadania select#przedmiot option',
      ($, option) => ({
        id: Number.parseInt($(option).val() as string),
        name: $(option).trim(),
      }),
    )
  }

  /**
   * List homework.
   *
   * @see https://synergia.librus.pl/moje_zadania
   * @param subjectId Subject ID, -1 for all of them
   * @param from      First day, e.g. 2015-12-14
   * @param to        Last day, e.g. 2015-12-20
   * @returns Homework without its content
   */
  listHomework(subjectId?: number | string, from?: string, to?: string): Promise<HomeworkEntry[]> {
    // Librus gets the text "undefined" for skipped filters and ignores it.
    const form = createForm({
      dataOd: String(from),
      dataDo: String(to),
      przedmiot: String(subjectId),
      submitFiltr: 'Filtruj',
    })

    return this.api._mapper(
      'moje_zadania',
      'table.decorated.myHomeworkTable tbody tr',
      parseHomework,
      'post',
      form,
    )
  }

  /**
   * Get details of homework.
   *
   * @see https://synergia.librus.pl/moje_zadania/podglad
   * @param id Homework ID
   * @returns Details, or 0 when there is no such homework
   */
  getHomework(id: number | string): Promise<OrMissing<HomeworkDetails>> {
    return this.api._tableMapper(
      `moje_zadania/podglad/${id}`,
      'table.decorated tbody',
      [
        'user',
        'title',
        'type',
        'from',
        'to',
        'content',
      ],
    )
  }
}
