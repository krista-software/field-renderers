package app.krista.extensions.clientrenderers.service;

import org.jvnet.hk2.annotations.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import javax.ws.rs.core.Response;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

@Service
public class RendererFileService {

    private static final Logger LOGGER = LoggerFactory.getLogger(RendererFileService.class);
    private static final String JS_RESOURCE_PATH = "/js/dynamic-field-renderers.js";

    private volatile String cachedContent = null;

    public Response getResponse() {
        try {
            String content = loadContent();
            String etag = Integer.toHexString(content.hashCode());
            return Response.ok(content)
                    .header("Content-Type", "application/javascript")
                    .header("Cache-Control", "public, max-age=31536000")
                    .header("ETag", "\"" + etag + "\"")
                    .build();
        } catch (IOException e) {
            LOGGER.error("Failed to read dynamic-field-renderer.js from classpath", e);
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity("Failed to load renderer file.")
                    .build();
        }
    }

    private String loadContent() throws IOException {
        if (cachedContent == null) {
            synchronized (this) {
                if (cachedContent == null) {
                    InputStream inputStream = getClass().getResourceAsStream(JS_RESOURCE_PATH);
                    if (inputStream == null) {
                        throw new IOException("Resource not found on classpath: " + JS_RESOURCE_PATH);
                    }
                    cachedContent = new String(inputStream.readAllBytes(), StandardCharsets.UTF_8);
                    LOGGER.info("dynamic-field-renderer.js loaded into cache ({} bytes)", cachedContent.length());
                }
            }
        }
        return cachedContent;
    }

}
