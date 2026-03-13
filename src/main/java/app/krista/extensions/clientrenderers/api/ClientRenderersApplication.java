package app.krista.extensions.clientrenderers.api;

import app.krista.extensions.clientrenderers.filter.CorsResponseFilter;
import org.jvnet.hk2.annotations.ContractsProvided;
import org.jvnet.hk2.annotations.Service;

import javax.ws.rs.ApplicationPath;
import javax.ws.rs.core.Application;
import java.util.Set;

@Service
@ContractsProvided(Application.class)
@ApplicationPath("/")
public class ClientRenderersApplication extends Application {

    @Override
    public Set<Class<?>> getClasses() {
        return Set.of(
                ClientRenderersResource.class,
                CorsResponseFilter.class
        );
    }

}
