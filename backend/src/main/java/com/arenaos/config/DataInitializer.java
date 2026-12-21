package com.arenaos.config;

import com.arenaos.entity.Game;
import com.arenaos.entity.User;
import com.arenaos.enums.Role;
import com.arenaos.repository.GameRepository;
import com.arenaos.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final GameRepository gameRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        if (!userRepository.existsByRole(Role.ADMIN)) {
            User admin = User.builder()
                    .playerId("AOS-000002")
                    .username("admin")
                    .displayName("ArenaOS Admin")
                    .email("admin@arenaos.com")
                    .passwordHash(passwordEncoder.encode("admin123"))
                    .role(Role.ADMIN)
                    .build();
            userRepository.save(admin);
        }

        if (gameRepository.count() == 0) {
            gameRepository.save(Game.builder().name("Valorant").coverImage("assets/games/valorant.svg").category("FPS").isPopular(true).build());
            gameRepository.save(Game.builder().name("Counter-Strike 2").coverImage("assets/games/cs2.svg").category("FPS").isPopular(true).build());
            gameRepository.save(Game.builder().name("League of Legends").coverImage("assets/games/lol.svg").category("MOBA").isPopular(true).build());
            gameRepository.save(Game.builder().name("Rocket League").coverImage("assets/games/rocket.svg").category("Sports").isPopular(true).build());
            gameRepository.save(Game.builder().name("Free Fire").coverImage("assets/games/freefire.svg").category("Battle Royale").isPopular(true).build());
            gameRepository.save(Game.builder().name("Apex Legends").coverImage("assets/games/apex.svg").category("Battle Royale").isPopular(false).build());
        }
    }
}
