/**
 * Create a multipart form the way axios does: without empty values and with
 * arrays sent as repeated `name[]` fields.
 *
 * Use it instead of `postForm` for requests which may be redirected: since 1.21
 * axios hangs on them when it has to build the form by itself.
 *
 * @param fields Values by field name
 * @returns Form ready to be sent
 */
export function createForm(fields: Record<string, unknown>): FormData {
  const form = new FormData()

  for (const [name, value] of Object.entries(fields)) {
    if (Array.isArray(value)) {
      value.forEach(item => form.append(`${name}[]`, String(item)))
    }
    else if (value !== undefined && value !== null) {
      form.append(name, String(value))
    }
  }

  return form
}
