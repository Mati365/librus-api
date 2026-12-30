import type { AnyNode, DocumentSelection, LibrusDocument } from '../../types/index.js'
import type { Grade } from './types.js'

/**
 * Parse boxes with grades.
 *
 * @param $    Grades page
 * @param cell Table cell with the boxes
 * @returns Grades
 */
export function parseGrades($: LibrusDocument, cell: DocumentSelection): Grade[] {
  return cell.find('span.grade-box').toArray().map(box => parseGrade($, box))
}

/**
 * Parse a single grade.
 *
 * @param $   Grades page
 * @param box Box with a link to the grade, or without it for some descriptive grades
 * @returns Grade
 */
function parseGrade($: LibrusDocument, box: AnyNode): Grade {
  const link = $(box).find('a').first()
  const href = link.attr('href') ?? ''
  const title = link.attr('title') ?? $(box).attr('title') ?? ''
  const label = link.length > 0
    ? link
    : $(box).find('.ocena').first()

  return {
    id: Number.parseInt(href.slice(href.lastIndexOf('/') + 1)),
    info: title.replace(/<\s*br\s*(?:\/\s*)?>/g, '\n'),
    // Asterisks mark corrected grades.
    value: label.text().trim().replace(/\*+$/, '').trim(),
    ...(isCorrected($, box) && { corrected: true }),
  }
}

/**
 * Tell whether a grade has been replaced. Librus puts such grades in brackets
 * together with the correction, which comes last: `[1 4+]`.
 *
 * @param $   Grades page
 * @param box Box of the grade
 * @returns Whether there is a correction after it
 */
function isCorrected($: LibrusDocument, box: AnyNode): boolean {
  return $(box).parent('span').text().trim().startsWith('[')
    && $(box).nextAll('span.grade-box').length > 0
}
