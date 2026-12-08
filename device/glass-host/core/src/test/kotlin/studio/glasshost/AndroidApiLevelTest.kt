package studio.glasshost

import org.codehaus.mojo.animal_sniffer.ClassListBuilder
import org.codehaus.mojo.animal_sniffer.SignatureChecker
import org.codehaus.mojo.animal_sniffer.logging.Logger
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import java.io.File

/**
 * The core runs on the Mirror's Android 6.0.1 (API 23), but these tests run it on JDK 17, which has
 * methods Android 6 lacks. This checks every class the core compiles to against an API 23
 * signature (Android 6.0's API plus the methods Android's D8 compiler backports), so a call such as
 * `Map.getOrDefault` (API 24) fails here instead of on the device.
 */
class AndroidApiLevelTest {
    private fun paths(property: String): List<File> =
        (System.getProperty(property) ?: error("run the tests with ./gradlew test"))
            .split(File.pathSeparator)
            .filter { it.isNotEmpty() }
            .map(::File)
            .filter { it.exists() }

    @Test
    fun `the core calls only what Android 6 (API 23) has`() {
        val classes = paths("android.classes")
        assertTrue(classes.isNotEmpty(), "no compiled classes to check")
        val problems = ArrayList<String>()
        val logger = object : Logger {
            override fun info(message: String) = Unit

            override fun info(message: String, t: Throwable) = Unit

            override fun debug(message: String) = Unit

            override fun debug(message: String, t: Throwable) = Unit

            override fun warn(message: String) {
                problems.add(message)
            }

            override fun warn(message: String, t: Throwable) {
                problems.add(message)
            }

            override fun error(message: String) {
                problems.add(message)
            }

            override fun error(message: String, t: Throwable) {
                problems.add(message)
            }
        }
        // Classes the core or its dependencies define exist at run time, so only Android's own are checked.
        val runtime = ClassListBuilder(logger)
        for (path in paths("android.classpath")) runtime.process(path)
        File(System.getProperty("android.signature")).inputStream().use { signature ->
            val checker = SignatureChecker(signature, runtime.packages, logger)
            checker.setSourcePath(emptyList())
            for (path in classes) checker.process(path)
        }
        assertEquals(emptyList<String>(), problems)
    }
}
