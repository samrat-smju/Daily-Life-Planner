import TextRecognition from '@react-native-ml-kit/text-recognition';
import { parseTimetableText, type ClassCandidate } from '../domain/timetable';

export type TimetableImageExtraction = {
  sourceUri: string;
  recognizedText: string;
  candidates: ClassCandidate[];
};

/**
 * Runs OCR on-device with Google ML Kit. Results are suggestions only:
 * the caller must let the user review/edit before persisting any timetable row.
 */
export async function extractTimetableFromImage(imageUri: string): Promise<TimetableImageExtraction> {
  if (!imageUri) throw new Error('Choose a timetable image first.');
  const result = await TextRecognition.recognize(imageUri);
  const recognizedText = result.text?.trim() ?? '';
  if (!recognizedText) {
    throw new Error('No readable text was found. Try a sharper, well-lit timetable photo or enter classes manually.');
  }

  return {
    sourceUri: imageUri,
    recognizedText,
    candidates: parseTimetableText(recognizedText)
  };
}
