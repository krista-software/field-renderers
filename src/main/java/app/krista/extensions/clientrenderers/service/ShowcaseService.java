package app.krista.extensions.clientrenderers.service;

import org.jvnet.hk2.annotations.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import javax.ws.rs.core.Response;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

@Service
public class ShowcaseService {

    private static final Logger LOGGER = LoggerFactory.getLogger(ShowcaseService.class);
    private static final String SHOWCASE_RESOURCE_PATH = "/showcase/index.html";

    private volatile String cachedContent = null;

    public Response getResponse() {

        try {

            String content = loadContent();
            return Response.ok(content)
                    .header("Content-Type", "text/html; charset=UTF-8")
                    .build();
        } catch (IOException e) {

            LOGGER.error("Failed to read showcase page from classpath", e);
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity("Failed to load showcase page.")
                    .build();
        }
    }

    private String loadContent() throws IOException {

        if (cachedContent == null) {

            synchronized (this) {

                if (cachedContent == null) {

                    InputStream inputStream = getClass().getResourceAsStream(SHOWCASE_RESOURCE_PATH);
                    if (inputStream == null) {

                        throw new IOException("Resource not found on classpath: " + SHOWCASE_RESOURCE_PATH);
                    }
                    cachedContent = new String(inputStream.readAllBytes(), StandardCharsets.UTF_8);
                    LOGGER.info("Showcase page loaded into cache ({} bytes)", cachedContent.length());
                }
            }
        }
        return cachedContent;
    }

}
