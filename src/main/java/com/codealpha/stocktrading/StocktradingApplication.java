package com.codealpha.stocktrading;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class StocktradingApplication {

	public static void main(String[] args) {
		SpringApplication.run(StocktradingApplication.class, args);
	}

}
