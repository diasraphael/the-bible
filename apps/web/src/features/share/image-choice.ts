import { storedChoice } from '../../lib/stored-choice'
import type { ImageShape, ImageStyle } from './verse-image'

/** The last style and shape chosen for a verse picture, so the next one starts the same. */
const style = storedChoice<ImageStyle>('verseImageStyle', ['cream', 'midnight', 'wine'], 'cream')
const shape = storedChoice<ImageShape>('verseImageShape', ['square', 'story'], 'square')

export const setImageStyle = style.set
export const useImageStyle = style.use
export const setImageShape = shape.set
export const useImageShape = shape.use
