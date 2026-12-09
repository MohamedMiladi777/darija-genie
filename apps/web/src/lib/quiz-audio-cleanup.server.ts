import "server-only"

import { eq } from "drizzle-orm"

import { getDb } from "@/db"
import {
  audioAssets,
  quizListeningQuestions,
  vocabularyAudio,
} from "@/db/schema"
import { deleteAudio } from "@/lib/azure-blob"

export async function deleteUnreferencedAudioAssets(
  audioAssetIds: Iterable<string>
): Promise<void> {
  const db = getDb()
  const uniqueIds = new Set(audioAssetIds)

  for (const audioAssetId of uniqueIds) {
    const removedAsset = await db.transaction(async (transaction) => {
      const [asset] = await transaction
        .select({
          id: audioAssets.id,
          container: audioAssets.container,
          storageKey: audioAssets.storageKey,
        })
        .from(audioAssets)
        .where(eq(audioAssets.id, audioAssetId))
        .for("update")
      if (!asset) return null

      const [quizReference] = await transaction
        .select({ id: quizListeningQuestions.id })
        .from(quizListeningQuestions)
        .where(eq(quizListeningQuestions.audioAssetId, audioAssetId))
        .limit(1)
      const [vocabularyReference] = await transaction
        .select({ vocabularyId: vocabularyAudio.vocabularyId })
        .from(vocabularyAudio)
        .where(eq(vocabularyAudio.audioAssetId, audioAssetId))
        .limit(1)

      if (quizReference || vocabularyReference) return null

      await transaction
        .delete(audioAssets)
        .where(eq(audioAssets.id, audioAssetId))
      return asset
    })

    if (removedAsset) {
      await deleteAudio(removedAsset.storageKey, removedAsset.container).catch(
        () => {}
      )
    }
  }
}
