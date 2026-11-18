// @ts-check
/**
 * Mount one topic of the creation journey on its own, without the mission
 * around it, for the component tests that exercise a single topic's sections.
 *
 * @param {() => import('../../js/steps/step-shell.js').TopicView} build
 * @returns {{ element: HTMLElement, destroy?: () => void }}
 */
export function mountTopic(build) {
  const topic = build()
  const element = document.createElement('div')
  element.className = 'step-view__sections'
  for (const section of topic.sections) if (section) element.append(section)
  return { element, destroy: topic.destroy }
}
