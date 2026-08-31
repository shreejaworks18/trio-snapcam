package expo.modules.facelandmarker

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.net.Uri
import android.util.Log
import androidx.exifinterface.media.ExifInterface
import com.google.mediapipe.framework.image.BitmapImageBuilder
import com.google.mediapipe.tasks.core.BaseOptions
import com.google.mediapipe.tasks.core.Delegate
import com.google.mediapipe.tasks.vision.core.RunningMode
import com.google.mediapipe.tasks.vision.facelandmarker.FaceLandmarker
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.InputStream
import kotlin.math.max

class FaceLandmarkerModule : Module() {
  private var landmarker: FaceLandmarker? = null
  private val lock = Any()

  override fun definition() = ModuleDefinition {
    Name("FaceLandmarker")

    OnDestroy {
      synchronized(lock) {
        landmarker?.close()
        landmarker = null
      }
    }

    AsyncFunction("detect") { uri: String ->
      val bitmap = loadBitmap(uri)
      try {
        synchronized(lock) {
          val detector = landmarker ?: createLandmarker().also { landmarker = it }
          val result = detector.detect(BitmapImageBuilder(bitmap).build())
          val face = result.faceLandmarks().firstOrNull() ?: return@AsyncFunction null
          val xy = FloatArray(face.size * 2)
          face.forEachIndexed { index, landmark ->
            xy[index * 2] = landmark.x()
            xy[index * 2 + 1] = landmark.y()
          }
          mapOf("xy" to xy)
        }
      } catch (error: Throwable) {
        Log.e(TAG, "detect failed for $uri", error)
        throw error
      } finally {
        if (!bitmap.isRecycled) {
          bitmap.recycle()
        }
      }
    }
  }

  private fun createLandmarker(): FaceLandmarker {
    val context = appContext.reactContext?.applicationContext
      ?: throw IllegalStateException("No Android context")
    val options = FaceLandmarker.FaceLandmarkerOptions.builder()
      .setBaseOptions(
        BaseOptions.builder()
          .setModelAssetPath("face_landmarker.task")
          .setDelegate(Delegate.CPU)
          .build()
      )
      .setRunningMode(RunningMode.IMAGE)
      .setNumFaces(1)
      .setMinFaceDetectionConfidence(0.5f)
      .setMinFacePresenceConfidence(0.5f)
      .setOutputFaceBlendshapes(false)
      .setOutputFacialTransformationMatrixes(false)
      .build()
    return FaceLandmarker.createFromOptions(context, options)
  }

  private fun androidContext() =
    appContext.currentActivity
      ?: appContext.reactContext?.applicationContext
      ?: throw IllegalStateException("No Android context")

  private fun openStream(uriString: String): InputStream {
    val uri = Uri.parse(uriString)
    val context = androidContext()
    return when (uri.scheme) {
      "content" -> context.contentResolver.openInputStream(uri)
        ?: throw IllegalArgumentException("Could not open $uriString")
      "file" -> File(uri.path ?: uriString.removePrefix("file://")).inputStream()
      else -> {
        val asFile = File(uriString.removePrefix("file://"))
        if (asFile.exists()) {
          asFile.inputStream()
        } else {
          context.contentResolver.openInputStream(uri)
            ?: throw IllegalArgumentException("Could not open $uriString")
        }
      }
    }
  }

  private fun loadBitmap(uriString: String): Bitmap {
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    openStream(uriString).use { BitmapFactory.decodeStream(it, null, bounds) }
    val longest = max(bounds.outWidth, bounds.outHeight).coerceAtLeast(1)
    val sample = Integer.highestOneBit((longest / MAX_EDGE).coerceAtLeast(1))
    val decoded = openStream(uriString).use { stream ->
      BitmapFactory.decodeStream(
        stream,
        null,
        BitmapFactory.Options().apply {
          inSampleSize = sample.coerceAtLeast(1)
          inPreferredConfig = Bitmap.Config.ARGB_8888
          inScaled = false
        }
      )
    } ?: throw IllegalArgumentException("Could not decode image at $uriString")

    return scaleToMaxEdge(applyExifRotation(uriString, ensureArgb8888(decoded)))
  }

  private fun scaleToMaxEdge(bitmap: Bitmap): Bitmap {
    val longest = max(bitmap.width, bitmap.height)
    if (longest <= MAX_EDGE) {
      return ensureArgb8888(bitmap)
    }
    val scale = MAX_EDGE.toFloat() / longest
    val width = (bitmap.width * scale).toInt().coerceAtLeast(1)
    val height = (bitmap.height * scale).toInt().coerceAtLeast(1)
    val scaled = ensureArgb8888(Bitmap.createScaledBitmap(bitmap, width, height, true))
    if (scaled !== bitmap) {
      bitmap.recycle()
    }
    return scaled
  }

  private fun applyExifRotation(uriString: String, bitmap: Bitmap): Bitmap {
    val orientation = try {
      openStream(uriString).use { stream ->
        ExifInterface(stream).getAttributeInt(
          ExifInterface.TAG_ORIENTATION,
          ExifInterface.ORIENTATION_NORMAL
        )
      }
    } catch (_: Exception) {
      ExifInterface.ORIENTATION_NORMAL
    }
    val rotation = when (orientation) {
      ExifInterface.ORIENTATION_ROTATE_90 -> 90f
      ExifInterface.ORIENTATION_ROTATE_180 -> 180f
      ExifInterface.ORIENTATION_ROTATE_270 -> 270f
      else -> 0f
    }
    if (rotation == 0f) {
      return bitmap
    }
    val matrix = Matrix().apply { postRotate(rotation) }
    val rotated = Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
    if (rotated !== bitmap) {
      bitmap.recycle()
    }
    return ensureArgb8888(rotated)
  }

  private fun ensureArgb8888(bitmap: Bitmap): Bitmap {
    if (bitmap.config == Bitmap.Config.ARGB_8888) {
      return bitmap
    }
    val converted = bitmap.copy(Bitmap.Config.ARGB_8888, false) ?: bitmap
    if (converted !== bitmap) {
      bitmap.recycle()
    }
    return converted
  }

  companion object {
    private const val TAG = "FaceLandmarker"
    private const val MAX_EDGE = 1280
  }
}
